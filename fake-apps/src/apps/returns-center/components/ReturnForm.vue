<template>
  <v-card class="pa-4" elevation="2">
    <div class="text-subtitle-2 font-weight-bold mb-2">Return Information</div>
    <v-select
      density="comfortable"
      :items="reasons"
      label="Return Reason"
      :model-value="form.reason"
      @update:model-value="$emit('update:reason', $event)"
    />
    <v-select
      density="comfortable"
      :items="conditions"
      label="Item Condition"
      :model-value="form.condition"
      @update:model-value="$emit('update:condition', $event)"
    />
    <v-radio-group
      density="comfortable"
      label="Refund Method"
      :model-value="form.refundMethod"
      @update:model-value="$emit('update:refund', $event)"
    >
      <v-radio v-for="method in refundMethods" :key="method" :label="method" :value="method" />
    </v-radio-group>
  </v-card>
</template>

<script setup>
  defineProps({
    form: {
      type: Object,
      required: true,
    },
    reasons: {
      type: Array,
      default: () => [],
    },
    conditions: {
      type: Array,
      default: () => [],
    },
    refundMethods: {
      type: Array,
      default: () => [],
    },
  })

  defineEmits(['update:reason', 'update:condition', 'update:refund'])
</script>
