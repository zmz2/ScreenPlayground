<template>
  <v-card class="pa-4" rounded="xl" variant="tonal">
    <div class="text-subtitle-1 font-weight-bold mb-3">Fee Details</div>
    <v-list class="bg-transparent" density="compact">
      <v-list-item :subtitle="`¥${subtotal.toFixed(2)}`" title="Subtotal" />
      <v-list-item :subtitle="`¥${packageFee.toFixed(2)}`" title="Packaging Fee" />
      <v-list-item :subtitle="`¥${deliveryFee.toFixed(2)}`" title="Delivery Fee" />
      <v-list-item v-if="discount > 0" :subtitle="`-¥${discount.toFixed(2)}`" title="Discount" />
    </v-list>
    <v-divider class="my-3" />
    <div class="d-flex align-center justify-space-between text-h6">
      <span>Total</span>
      <span class="text-primary">¥{{ total.toFixed(2) }}</span>
    </div>
  </v-card>
</template>

<script setup>
  const props = defineProps({
    subtotal: {
      type: Number,
      default: 0,
    },
    packageFee: {
      type: Number,
      default: 0,
    },
    deliveryFee: {
      type: Number,
      default: 0,
    },
    discount: {
      type: Number,
      default: 0,
    },
    total: {
      type: Number,
      default: 0,
    },
  })
</script>
