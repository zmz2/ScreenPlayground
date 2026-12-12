<template>
  <v-sheet v-if="cart.totalQuantity > 0" class="cart-drawer pa-4" elevation="4">
    <div class="d-flex align-center justify-space-between mb-2">
      <div>
        <div class="text-subtitle-1 font-weight-bold">{{ cart.totalQuantity }} items selected</div>
        <div class="text-body-2 text-medium-emphasis">
          Subtotal ¥{{ cart.subtotal.toFixed(2) }}
          <span v-if="cart.reachThresholdHint" class="text-primary ms-2">{{ cart.reachThresholdHint }}</span>
        </div>
      </div>
      <div class="text-h6 text-primary">Total ¥{{ cart.total.toFixed(2) }}</div>
    </div>
    <div class="scroll-area">
      <div v-for="item in cart.items" :key="item.key" class="cart-item py-3">
        <div class="d-flex justify-space-between align-start">
          <div>
            <div class="text-body-1 font-weight-medium">{{ item.name }} ({{ item.spec }})</div>
            <div v-if="item.options?.length" class="text-caption text-medium-emphasis">
              <span v-for="opt in item.options" :key="opt.label + opt.value" class="me-2">
                {{ opt.label }}：{{ opt.value }}
                <span v-if="opt.price">+¥{{ opt.price }}</span>
              </span>
            </div>
          </div>
          <div class="text-body-1 text-primary">¥{{ item.price.toFixed(2) }}</div>
        </div>
        <div class="d-flex align-center justify-end mt-2">
          <v-btn icon="mdi-minus" size="x-small" variant="tonal" @click="changeQty(item, item.qty - 1)" />
          <span class="mx-3">{{ item.qty }}</span>
          <v-btn
            color="primary"
            icon="mdi-plus"
            size="x-small"
            variant="tonal"
            @click="changeQty(item, item.qty + 1)"
          />
        </div>
      </div>
    </div>
    <div class="d-flex align-center justify-space-between mt-3">
      <v-btn color="primary" variant="text" @click="cart.clear">Clear Cart</v-btn>
      <v-btn color="primary" rounded="pill" @click="$emit('checkout')">Checkout</v-btn>
    </div>
  </v-sheet>
</template>

<script setup>
  import { useCartStore } from '@/apps/takeout/stores/cart'

  const emit = defineEmits(['checkout'])

  const cart = useCartStore()

  function changeQty (item, qty) {
    cart.updateQuantity(item.key, qty)
  }
</script>

<style scoped>
.cart-drawer {
  border-radius: 24px 24px 0 0;
  background: rgba(255, 255, 255, 0.95);
}

.scroll-area {
  max-height: 220px;
  overflow-y: auto;
}
</style>
