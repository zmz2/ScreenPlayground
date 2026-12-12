<template>
  <v-card class="pa-4" rounded="xl" variant="tonal">
    <div class="d-flex align-center justify-space-between mb-3">
      <div class="text-subtitle-1 font-weight-bold">Discounts & Invoice</div>
      <v-btn prepend-icon="mdi-receipt" size="small" variant="text" @click="$emit('toggle-invoice')">
        {{ invoiceNeeded ? 'Remove Invoice' : 'Need Invoice' }}
      </v-btn>
    </div>
    <v-select
      v-model="couponId"
      :disabled="couponItems.length === 0"
      hide-details
      item-title="title"
      item-value="value"
      :items="couponItems"
      label="Coupon"
      placeholder="No coupons available"
      variant="outlined"
    />
    <v-textarea
      v-model="remark"
      class="mt-4"
      label="Order Note"
      rows="2"
      variant="outlined"
    />
  </v-card>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    coupons: {
      type: Array,
      default: () => [],
    },
    modelValue: {
      type: String,
      default: '',
    },
    invoiceNeeded: {
      type: Boolean,
      default: false,
    },
    remark: {
      type: String,
      default: '',
    },
  })

  const emit = defineEmits(['update:modelValue', 'update:remark', 'toggle-invoice'])

  const couponItems = computed(() =>
    props.coupons.map(coupon => ({
      title: `${coupon.name} (Spend ${coupon.threshold} save ${coupon.discount})`,
      value: coupon.id,
    })),
  )

  const couponId = computed({
    get: () => props.modelValue,
    set: value => emit('update:modelValue', value),
  })

  const remark = computed({
    get: () => props.remark,
    set: value => emit('update:remark', value),
  })
</script>
