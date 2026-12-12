<template>
  <v-container class="py-6 inventory-orders" data-testid="inventory-orders-root">
    <section class="page-top mb-5">
      <div>
        <h1 class="text-h5 font-weight-bold mb-1">Restock Orders</h1>
        <p class="text-body-2 text-medium-emphasis mb-0">Push draft orders through submit, approve, and receive to complete the restock cycle.</p>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <v-btn color="secondary" variant="text" @click="router.push('/apps/inventory')">Back to Home</v-btn>
        <v-btn color="secondary" variant="text" @click="router.push('/apps/inventory/operations')">Transfers & Stocktake</v-btn>
        <v-btn color="secondary" variant="text" @click="router.push('/apps/inventory/history')">Stock Changes</v-btn>
      </div>
    </section>

    <v-row class="mb-4" dense>
      <v-col cols="12" md="3">
        <v-card class="pa-4 h-100" elevation="1">
          <div class="text-caption text-medium-emphasis">Draft</div>
          <div class="text-h6 mt-1">{{ draftOrders.length }}</div>
        </v-card>
      </v-col>
      <v-col cols="12" md="3">
        <v-card class="pa-4 h-100" elevation="1">
          <div class="text-caption text-medium-emphasis">Pending Approval</div>
          <div class="text-h6 mt-1">{{ submittedOrders.length }}</div>
        </v-card>
      </v-col>
      <v-col cols="12" md="3">
        <v-card class="pa-4 h-100" elevation="1">
          <div class="text-caption text-medium-emphasis">Pending Receipt</div>
          <div class="text-h6 mt-1">{{ approvedOrders.length }}</div>
        </v-card>
      </v-col>
      <v-col cols="12" md="3">
        <v-card class="pa-4 h-100" elevation="1">
          <div class="text-caption text-medium-emphasis">Received</div>
          <div class="text-h6 mt-1">{{ receivedOrders.length }}</div>
        </v-card>
      </v-col>
    </v-row>

    <v-card class="pa-4 mb-4" elevation="2">
      <div class="text-subtitle-1 font-weight-bold mb-3">Purchase Orders</div>
      <v-table density="compact">
        <thead>
          <tr>
            <th>Order ID</th>
            <th>Product</th>
            <th>Quantity</th>
            <th>Status</th>
            <th>Next Step</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="order in store.purchaseOrders" :key="order.id">
            <td>{{ order.id.slice(-8) }}</td>
            <td>{{ itemName(order.itemId) }}</td>
            <td>{{ order.qty }}</td>
            <td>{{ statusLabel(order.status) }}</td>
            <td>
              <div class="d-flex flex-wrap gap-1">
                <v-btn
                  color="primary"
                  data-testid="inventory-submit-po"
                  :disabled="order.status !== 'draft'"
                  size="x-small"
                  variant="text"
                  @click="handleSubmitPO(order.id)"
                >
                  Submit
                </v-btn>
                <v-btn
                  color="secondary"
                  data-testid="inventory-approve-po"
                  :disabled="order.status !== 'submitted'"
                  size="x-small"
                  variant="text"
                  @click="handleApprovePO(order.id)"
                >
                  Approve
                </v-btn>
                <v-btn
                  color="success"
                  data-testid="inventory-receive-po"
                  :disabled="order.status !== 'approved'"
                  size="x-small"
                  variant="text"
                  @click="handleReceivePO(order.id)"
                >
                  Receive
                </v-btn>
              </div>
            </td>
          </tr>
          <tr v-if="store.purchaseOrders.length === 0">
            <td class="text-medium-emphasis" colspan="5">No restock orders yet. Go back to home to create one for an abnormal item.</td>
          </tr>
        </tbody>
      </v-table>
    </v-card>

    <v-card class="pa-4" elevation="1">
      <div class="text-subtitle-1 font-weight-bold mb-2">Suggestions</div>
      <ul class="text-body-2 pl-4 mb-0">
        <li>Please submit draft orders on the same day to prevent abnormal stock from worsening.</li>
        <li>For approved but unreceived orders, prioritize following up on delivery time.</li>
        <li>After receiving, go to "Stock Changes" to verify quantity updates are correct.</li>
      </ul>
    </v-card>

    <v-snackbar v-model="snack.open" :color="snack.color" timeout="2200">
      {{ snack.text }}
    </v-snackbar>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, reactive } from 'vue'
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

  onMounted(() => {
    if (store.items.length === 0) {
      store.loadInventory()
    }
  })

  const draftOrders = computed(() => store.purchaseOrders.filter(order => order.status === 'draft'))
  const submittedOrders = computed(() => store.purchaseOrders.filter(order => order.status === 'submitted'))
  const approvedOrders = computed(() => store.purchaseOrders.filter(order => order.status === 'approved'))
  const receivedOrders = computed(() => store.purchaseOrders.filter(order => order.status === 'received'))

  function itemName (id) {
    return store.items.find(item => item.id === id)?.name || id
  }

  function statusLabel (status = 'draft') {
    const map = {
      draft: 'Draft',
      submitted: 'Pending Approval',
      approved: 'Pending Receipt',
      received: 'Received',
    }
    return map[status] || status
  }

  function handleSubmitPO (orderId) {
    const ok = store.submitPO(orderId)
    if (ok) {
      showSnack('Restock order submitted')
    } else {
      showSnack('Submission failed, please check order status', 'error')
    }
  }

  function handleApprovePO (orderId) {
    const ok = store.approvePO(orderId)
    if (ok) {
      showSnack('Restock order approved')
    } else {
      showSnack('Approval failed, please check order status', 'error')
    }
  }

  function handleReceivePO (orderId) {
    const ok = store.receivePO(orderId)
    if (ok) {
      showSnack('Receipt confirmed, stock updated')
    } else {
      showSnack('Receipt failed, please check order status', 'error')
    }
  }
</script>

<style scoped>
.inventory-orders {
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
