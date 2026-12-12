<template>
  <v-container class="py-6 inventory-home" data-testid="inventory-home-root">
    <!-- New User Guide (shown on first visit) -->
    <v-alert
      v-if="showGuide"
      class="mb-4 guide-alert"
      closable
      type="info"
      variant="tonal"
      @click:close="dismissGuide"
    >
      <template #title>Welcome to Inventory Management</template>
      <div class="guide-content">
        <p class="mb-2">This app helps you manage product inventory. Main workflow:</p>
        <div class="guide-steps">
          <div class="guide-step"><span class="step-num">1</span> View abnormal inventory items in "Today's Priority Items"</div>
          <div class="guide-step"><span class="step-num">2</span> Click "Open Item" to enter detail page for restocking or counting</div>
          <div class="guide-step"><span class="step-num">3</span> Or click "Create Restock Order" to quickly create a purchase order</div>
        </div>
        <div class="guide-tips mt-2">
          <div><v-icon size="small">mdi-information</v-icon> <strong>Safety Stock</strong>: System reminds restock when inventory falls below this value</div>
          <div><v-icon size="small">mdi-calculator</v-icon> <strong>Recommended Restock Qty</strong>: Automatically calculated based on daily consumption and lead time</div>
          <div><v-icon size="small">mdi-clock-outline</v-icon> <strong>Continue Previous</strong>: Automatically remembers recently viewed items</div>
        </div>
      </div>
    </v-alert>

    <section class="home-top mb-5">
      <div>
        <h1 class="text-h5 font-weight-bold mb-1">Which Inventory Task to Handle First Today</h1>
        <p class="text-body-2 text-medium-emphasis mb-0">{{ headlineText }}</p>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <v-btn color="primary" data-testid="inventory-open-orders" variant="tonal" @click="router.push('/apps/inventory/orders')">
          Handle Pending Restock
        </v-btn>
        <v-btn color="secondary" data-testid="inventory-open-history" variant="text" @click="router.push('/apps/inventory/history')">
          Recent Changes
        </v-btn>
      </div>
    </section>

    <v-alert v-if="store.error" class="mb-3" type="error" variant="tonal">{{ store.error }}</v-alert>
    <v-alert v-if="store.validationMessage" class="mb-3" type="warning" variant="tonal">{{ store.validationMessage }}</v-alert>

    <section class="entry-grid mb-4">
      <v-card class="pa-4 entry-card" elevation="2">
        <div class="entry-kicker">Restock First</div>
        <div class="text-subtitle-1 font-weight-bold mt-1">Prioritize the most urgent out-of-stock items</div>
        <p class="text-body-2 text-medium-emphasis mt-2 mb-4">{{ restockEntryText }}</p>
        <v-btn color="primary" data-testid="inventory-home-go-orders" variant="tonal" @click="router.push('/apps/inventory/orders')">
          Go to Restock Page
        </v-btn>
      </v-card>

      <v-card class="pa-4 entry-card" elevation="2">
        <div class="entry-kicker">Verify First</div>
        <div class="text-subtitle-1 font-weight-bold mt-1">Handle discrepancies or temporary replacements</div>
        <p class="text-body-2 text-medium-emphasis mt-2 mb-4">{{ operationsEntryText }}</p>
        <v-btn color="primary" data-testid="inventory-home-go-operations" variant="tonal" @click="router.push('/apps/inventory/operations')">
          Go to Operations
        </v-btn>
      </v-card>

      <v-card class="pa-4 entry-card" elevation="2">
        <div class="entry-kicker">Continue Previous</div>
        <div class="text-subtitle-1 font-weight-bold mt-1">Return to recently viewed items</div>
        <p class="text-body-2 text-medium-emphasis mt-2 mb-4">{{ continuityText }}</p>
        <v-btn
          color="primary"
          data-testid="inventory-continue-item"
          :disabled="!continueItemId"
          variant="tonal"
          @click="openItem(continueItemId)"
        >
          Open Item
        </v-btn>
      </v-card>
    </section>

    <v-card class="pa-4 mb-4" elevation="2">
      <div class="d-flex align-center justify-space-between flex-wrap gap-2 mb-3">
        <div>
          <div class="text-subtitle-1 font-weight-bold">Today's Priority Items</div>
          <div class="text-body-2 text-medium-emphasis mt-1">First confirm inventory, then decide whether to restock or temporarily replace.</div>
        </div>
        <div class="d-flex flex-wrap align-center gap-2">
          <v-chip-group :model-value="store.filter" selected-class="bg-primary text-white" @update:model-value="store.setFilter">
            <v-chip value="all">All</v-chip>
            <v-chip value="low">Abnormal Only</v-chip>
            <v-chip value="healthy">In Stock</v-chip>
          </v-chip-group>
          <v-select
            density="compact"
            hide-details
            :items="categoryOptions"
            label="Category"
            :model-value="store.categoryFilter"
            style="max-width: 160px;"
            @update:model-value="store.setCategory"
          />
          <v-btn-toggle :model-value="store.sortBy" density="compact" divided mandatory @update:model-value="store.setSort">
            <v-btn value="stock" size="small">Stock</v-btn>
            <v-btn value="name" size="small">Name</v-btn>
            <v-btn value="risk" size="small">Risk</v-btn>
          </v-btn-toggle>
        </div>
      </div>
      <v-text-field
        class="mb-2"
        clearable
        density="compact"
        label="Search Products"
        :model-value="store.search"
        prepend-inner-icon="mdi-magnify"
        @update:model-value="store.setSearch"
      />

      <div v-if="riskItems.length > 0" class="item-grid" data-testid="inventory-risk-table">
        <article
          v-for="item in riskItems"
          :key="item.id"
          class="item-card"
          :class="{ 'item-visited': isItemVisited(item.id), 'item-low': item.stock < item.threshold, 'item-critical': item.stock === 0 }"
        >
          <div class="item-header-row">
            <div class="font-weight-medium">{{ item.name }}</div>
            <!-- Elder: Enhanced visited badge with more prominent visual indicator -->
            <div v-if="isItemVisited(item.id)" class="visited-badge elder-badge">
              <v-icon color="primary" size="x-small">mdi-clock-check-outline</v-icon>
              <span>Viewed</span>
            </div>
            <!-- Elder: Low stock warning badge for quick identification -->
            <div v-if="item.stock < item.threshold" class="stock-warning-badge" :class="{ critical: item.stock === 0 }">
              <v-icon :color="item.stock === 0 ? 'white' : 'white'" size="x-small">{{ item.stock === 0 ? 'mdi-alert' : 'mdi-alert-circle' }}</v-icon>
              <span>{{ item.stock === 0 ? 'Out of Stock' : 'Low Stock' }}</span>
            </div>
          </div>
          <div class="text-caption text-medium-emphasis mt-1">{{ item.category }} · {{ item.supplier }}</div>
          <div class="item-stats">
            <div class="stat-row">
              <v-tooltip location="bottom" text="Actual quantity in current warehouse">
                <template #activator="{ props }">
                  <span v-bind="props" class="stat-label">Stock <strong :class="item.stock < item.threshold ? (item.stock === 0 ? 'text-critical' : 'text-warning') : ''">{{ item.stock }}</strong></span>
                </template>
              </v-tooltip>
              <v-tooltip location="bottom" text="System reminds restock when inventory falls below this value">
                <template #activator="{ props }">
                  <span v-bind="props" class="stat-label">/ Safety Stock {{ item.threshold }}</span>
                </template>
              </v-tooltip>
            </div>
            <div class="stat-row">
              <v-tooltip location="bottom" :text="`Calculated based on daily consumption × lead time: ${item.velocity||1}×${item.leadTime||1}=${recommendQty(item)} units`">
                <template #activator="{ props }">
                  <span v-bind="props" class="stat-recommend">Recommended to restock {{ recommendQty(item) }} units</span>
                </template>
              </v-tooltip>
            </div>
          </div>
          <div class="d-flex flex-wrap gap-2">
            <v-btn
              color="primary"
              data-testid="inventory-open-item"
              size="small"
              variant="tonal"
              @click="openItem(item.id)"
            >Open Item</v-btn>
            <v-btn
              color="primary"
              data-testid="inventory-quick-restock"
              :loading="restockingId === item.id"
              size="small"
              variant="text"
              @click="quickRestock(item)"
            >
              Restock to Safety
            </v-btn>
            <v-btn
              color="secondary"
              data-testid="inventory-quick-po"
              :loading="creatingPoId === item.id"
              size="small"
              variant="text"
              @click="createPoFor(item)"
            >
              Create Restock Order
            </v-btn>
          </div>
        </article>
      </div>
      <div v-else class="empty-state-box">
        <svg class="empty-state-icon" fill="none" viewBox="0 0 80 60" xmlns="http://www.w3.org/2000/svg">
          <rect
            height="40"
            rx="4"
            stroke="#94a3b8"
            stroke-width="1.5"
            width="60"
            x="10"
            y="10"
          />
          <line
            stroke="#94a3b8"
            stroke-linecap="round"
            stroke-width="2"
            x1="20"
            x2="60"
            y1="25"
            y2="25"
          />
          <line
            stroke="#94a3b8"
            stroke-linecap="round"
            stroke-width="2"
            x1="20"
            x2="50"
            y1="35"
            y2="35"
          />
          <circle
            cx="60"
            cy="45"
            fill="#dbeafe"
            r="12"
            stroke="#3b82f6"
            stroke-width="1.5"
          />
          <path d="M56 45h8M60 41v8" stroke="#3b82f6" stroke-linecap="round" stroke-width="1.5" />
        </svg>
        <p class="empty-state-title">No matching products found</p>
        <p class="empty-state-desc">Try adjusting filter conditions, or add a new product</p>
        <v-btn color="primary" size="small" variant="tonal" @click="showAddDialog = true">Add Product</v-btn>
      </div>
    </v-card>

    <v-dialog v-model="showAddDialog" width="420">
      <v-card>
        <v-card-title class="text-h6">Add Product</v-card-title>
        <v-card-text>
          <v-text-field v-model="newItem.name" density="comfortable" label="Product Name" />
          <v-select v-model="newItem.category" density="comfortable" :items="categories" label="Category" />
          <v-text-field
            v-model.number="newItem.stock"
            density="comfortable"
            label="Current Stock"
            min="0"
            type="number"
          />
          <v-text-field
            v-model.number="newItem.threshold"
            density="comfortable"
            label="Safety Stock"
            min="1"
            type="number"
          />
          <v-select v-model="newItem.supplier" density="comfortable" :items="suppliers" label="Supplier" />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="showAddDialog = false">Cancel</v-btn>
          <v-btn color="primary" :disabled="!newItem.name.trim()" variant="tonal" @click="handleAdd">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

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

  const categories = ['Home', 'Office', 'Food', 'Digital', 'Other']
  const suppliers = ['Liancai', 'Coffee Shop', 'Digital Warehouse', 'Home Collection', 'Not Specified']

  // New user guide state
  const showGuide = ref(false)
  const visitedItems = ref(new Set())

  function dismissGuide () {
    showGuide.value = false
    localStorage.setItem('inventory_guide_dismissed', 'true')
  }

  function isItemVisited (itemId) {
    return visitedItems.value.has(itemId)
  }

  // Restore visited items from localStorage
  function restoreVisitedItems () {
    try {
      const saved = localStorage.getItem('inventory_visited_items')
      if (saved) {
        visitedItems.value = new Set(JSON.parse(saved))
      }
    } catch {}
  }

  function persistVisitedItems () {
    try {
      localStorage.setItem('inventory_visited_items', JSON.stringify([...visitedItems.value]))
    } catch {}
  }

  const showAddDialog = ref(false)
  const snack = reactive({ open: false, text: '', color: 'info' })
  const restockingId = ref(null)
  const creatingPoId = ref(null)
  const newItem = reactive({
    name: '',
    category: 'Office',
    stock: 0,
    threshold: 5,
    supplier: 'Liancai',
  })

  const categoryOptions = computed(() => {
    const cats = [...new Set(store.items.map(i => i.category))]
    return ['all', ...cats]
  })

  const riskItems = computed(() => {
    const now = Date.now()
    const score = item => {
      const shortage = Math.max(0, item.threshold - item.stock)
      const expiryRisk = item.expiry && item.expiry < now + 7 * 86_400_000 ? 2 : 0
      return shortage * 2 + (item.leadTime || 1) + expiryRisk
    }
    return [...store.filteredItems]
      .sort((a, b) => score(b) - score(a))
      .slice(0, 8)
  })

  const latestLog = computed(() => store.stockLogs[0] || null)
  const headlineText = computed(() => {
    if (riskItems.value[0]) {
      const item = riskItems.value[0]
      return `${item.name} current stock ${item.stock}, safety stock ${item.threshold}, recommended to open item details to confirm restock quantity.`
    }
    return `${store.openPOCount} restock orders pending, can start from restock or counting.`
  })
  const continueItemId = computed(() => {
    if (store.lastVisitedItemId) return store.lastVisitedItemId
    if (latestLog.value?.itemId) return latestLog.value.itemId
    return riskItems.value[0]?.id || ''
  })
  const restockEntryText = computed(() => {
    if (store.openPOCount > 0) {
      return `${store.openPOCount} restock orders not yet submitted, first confirm today's restock items and quantities.`
    }
    return `${store.lowCount} items below safety stock, can first organize a new restock order.`
  })
  const operationsEntryText = computed(() => {
    if (store.forecastShortageCount > 0) {
      return `In the next 7 days, ${store.forecastShortageCount} items may run out. First verify differences, then decide whether to temporarily replace.`
    }
    return 'First handle account-reality discrepancies, then decide whether to do temporary replacements.'
  })

  const continuityText = computed(() => {
    if (latestLog.value) {
      return `${latestLog.value.name} recently adjusted from ${latestLog.value.before} to ${latestLog.value.after}.`
    }
    return 'No recent records yet, can start from the abnormal list.'
  })

  onMounted(() => {
    if (store.items.length === 0) {
      store.loadInventory()
    }
    // Restore new user guide state
    const guideDismissed = localStorage.getItem('inventory_guide_dismissed')
    if (!guideDismissed) {
      showGuide.value = true
    }
    // Restore visited items record
    restoreVisitedItems()
  })

  function recommendQty (item) {
    const shortage = Math.max(0, item.threshold - item.stock)
    return Math.max(shortage, Math.ceil((item.velocity || 1) * (item.leadTime || 1)))
  }

  function openItem (itemId) {
    if (!itemId) return
    store.markItemVisited(itemId)
    // Record visited state (persistent)
    visitedItems.value.add(itemId)
    persistVisitedItems()
    router.push(`/apps/inventory/item/${itemId}`)
  }

  function quickRestock (item) {
    if (restockingId.value) return
    restockingId.value = item.id
    const delta = Math.max(0, item.threshold - item.stock)
    if (!delta) {
      restockingId.value = null
      return
    }
    store.adjustStock(item.id, delta)
    snack.text = `Restocked ${item.name} with ${delta} units`
    snack.color = 'success'
    snack.open = true
    setTimeout(() => {
      restockingId.value = null
    }, 500)
  }

  function createPoFor (item) {
    if (creatingPoId.value) return
    creatingPoId.value = item.id
    store.createPO(item.id, recommendQty(item))
    snack.text = `Created restock order for ${item.name}`
    snack.color = 'success'
    snack.open = true
    setTimeout(() => {
      creatingPoId.value = null
    }, 500)
  }

  function quickAddItem () {
    const suffix = String(Date.now()).slice(-4)
    const ok = store.addItem({
      name: `Temporary Replacement-${suffix}`,
      category: 'Office',
      stock: 0,
      threshold: 5,
      supplier: 'Liancai',
    })
    if (!ok) {
      snack.text = store.validationMessage || 'Add failed'
      snack.color = 'error'
      snack.open = true
      return
    }
    snack.text = 'Product added, can continue to click other entries'
    snack.color = 'success'
    snack.open = true
  }

  function handleAdd () {
    const ok = store.addItem(newItem)
    if (!ok) return
    newItem.name = ''
    newItem.category = 'Office'
    newItem.stock = 0
    newItem.threshold = 5
    newItem.supplier = 'Liancai'
    showAddDialog.value = false
    snack.text = 'Product saved'
    snack.color = 'success'
    snack.open = true
  }
</script>

<style scoped>
/* ============================================
   INVENTORY APP - VISUAL DESIGN OVERHAUL
   Color System & Visual Hierarchy
   ============================================ */

.inventory-home {
  max-width: 1320px;
  --color-primary: #2563eb;
  --color-success: #16a34a;
  --color-warning: #ea580c;
  --color-critical: #dc2626;
  --color-bg: #f8fafc;
  --color-card: #ffffff;
  --color-text: #1e293b;
  --color-text-muted: #64748b;
  --color-border: #e2e8f0;
}

/* Brand header accent */
.inventory-home::before {
  content: '';
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, var(--color-primary), #3b82f6, #60a5fa);
  z-index: 100;
}

/* New user guide tips */
.guide-alert {
  border-left: 4px solid var(--color-primary);
  background: linear-gradient(135deg, rgba(37, 99, 235, 0.04), rgba(37, 99, 235, 0.08));
}

.guide-content {
  font-size: 14px;
  line-height: 1.6;
}

.guide-steps {
  display: grid;
  gap: 8px;
  margin: 10px 0;
}

.guide-step {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
}

.step-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  background: var(--color-primary);
  color: white;
  border-radius: 50%;
  font-size: 12px;
  font-weight: bold;
  flex-shrink: 0;
}

.guide-tips {
  display: grid;
  gap: 6px;
  font-size: 12px;
  color: var(--color-text-muted);
  background: rgba(37, 99, 235, 0.06);
  padding: 10px 12px;
  border-radius: 8px;
  border-left: 3px solid var(--color-primary);
}

.guide-tips > div {
  display: flex;
  align-items: center;
  gap: 6px;
}

.entry-grid {
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.entry-card {
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background: var(--color-card);
  box-shadow: 0 2px 8px rgba(30, 41, 59, 0.06);
  position: relative;
  overflow: hidden;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.entry-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 4px;
  height: 100%;
  background: var(--color-primary);
  border-radius: 12px 0 0 12px;
}

.entry-card:nth-child(1)::before {
  background: linear-gradient(180deg, var(--color-warning), #f97316);
}

.entry-card:nth-child(2)::before {
  background: linear-gradient(180deg, var(--color-primary), #3b82f6);
}

.entry-card:nth-child(3)::before {
  background: linear-gradient(180deg, var(--color-success), #22c55e);
}

.entry-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 24px rgba(30, 41, 59, 0.12);
  border-color: rgba(37, 99, 235, 0.2);
}

.entry-kicker {
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-primary);
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 6px;
}

.entry-kicker::before {
  content: '';
  display: inline-block;
  width: 6px;
  height: 6px;
  background: currentColor;
  border-radius: 50%;
}

.item-grid {
  display: grid;
  gap: 14px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.item-card {
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 16px;
  background: var(--color-card);
  display: grid;
  gap: 12px;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  box-shadow: 0 1px 4px rgba(30, 41, 59, 0.04);
}

.item-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(30, 41, 59, 0.1);
  border-color: rgba(37, 99, 235, 0.2);
}

/* Visited item card - blue accent */
.item-card.item-visited {
  border-left: 4px solid var(--color-primary);
  background: linear-gradient(135deg, rgba(37, 99, 235, 0.03), var(--color-card));
}

/* Low stock card - orange/red accent with warning background */
.item-card.item-low {
  border: 1.5px solid rgba(234, 88, 12, 0.4);
  border-left: 4px solid var(--color-warning);
  background: linear-gradient(135deg, rgba(234, 88, 12, 0.06), var(--color-card));
}

/* Critical out of stock - red accent */
.item-card.item-low.item-critical {
  border-color: rgba(220, 38, 38, 0.4);
  border-left-color: var(--color-critical);
  background: linear-gradient(135deg, rgba(220, 38, 38, 0.06), var(--color-card));
}

.item-card.item-low:hover {
  background: var(--color-card);
}

/* Low stock item enhanced tips */
.item-card.item-low .item-stats {
  color: var(--color-warning);
  font-weight: 500;
}

.item-card.item-low.item-critical .item-stats {
  color: var(--color-critical);
}

/* Table header row */
.item-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

/* Elder: Enhanced visited badge with stronger visual indicator */
.visited-badge.elder-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--color-primary);
  background: rgba(37, 99, 235, 0.1);
  padding: 4px 10px;
  border-radius: 12px;
  flex-shrink: 0;
  border: 1px solid rgba(37, 99, 235, 0.2);
  font-weight: 600;
}

/* Elder: Stock warning badge for quick identification */
.stock-warning-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: #fff;
  background: var(--color-warning);
  padding: 5px 12px;
  border-radius: 14px;
  flex-shrink: 0;
  font-weight: 700;
  box-shadow: 0 2px 8px rgba(234, 88, 12, 0.35);
  text-transform: uppercase;
  letter-spacing: 0.02em;
}

.stock-warning-badge .v-icon {
  font-size: 14px;
}

/* Critical out of stock badge */
.stock-warning-badge.critical {
  background: var(--color-critical);
  box-shadow: 0 2px 8px rgba(220, 38, 38, 0.35);
}

.item-stats {
  display: grid;
  gap: 4px;
  font-size: 14px;
  color: rgba(71, 85, 105, 0.92);
}

.stat-row {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.stat-label,
.stat-recommend {
  cursor: help;
  border-bottom: 1px dashed var(--color-text-muted);
}

.stat-recommend {
  color: var(--color-primary);
  font-weight: 600;
}

.text-warning {
  color: var(--color-warning) !important;
}

.text-critical {
  color: var(--color-critical) !important;
}

.home-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 14px;
  border-bottom: 2px solid var(--color-primary);
  margin-bottom: 20px;
  position: relative;
}

.home-top::after {
  content: '';
  position: absolute;
  bottom: -2px;
  left: 0;
  width: 120px;
  height: 2px;
  background: linear-gradient(90deg, var(--color-primary), transparent);
}

.continuity-card {
  border: 1px solid rgba(30, 64, 175, 0.24);
  background: linear-gradient(140deg, rgba(30, 64, 175, 0.08), rgba(30, 64, 175, 0.02));
}

@media (max-width: 960px) {
  .entry-grid,
  .item-grid {
    grid-template-columns: 1fr;
  }

  .home-top {
    flex-direction: column;
  }
}

/* Empty State Box */
.empty-state-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 36px 24px;
  background: linear-gradient(135deg, var(--color-card), var(--color-bg));
  border: 2px dashed var(--color-border);
  border-radius: 16px;
  text-align: center;
  min-height: 160px;
  position: relative;
  overflow: hidden;
}

.empty-state-box::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--color-primary), var(--color-success), var(--color-primary));
}

.empty-state-box .empty-state-icon {
  width: 72px;
  height: 54px;
  margin-bottom: 14px;
  opacity: 0.85;
}

.empty-state-box .empty-state-title {
  color: var(--color-text);
  font-size: 15px;
  font-weight: 600;
  margin: 0 0 6px;
}

.empty-state-box .empty-state-desc {
  color: var(--color-text-muted);
  font-size: 13px;
  margin: 0 0 14px;
}
</style>
