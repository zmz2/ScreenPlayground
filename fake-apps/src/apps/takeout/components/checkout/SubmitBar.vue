<template>
  <v-sheet class="pa-4 rounded-xl" elevation="4">
    <div class="d-flex align-center justify-space-between">
      <div>
        <div class="text-body-2 text-medium-emphasis">Estimated delivery {{ eta }}</div>
        <div class="text-h6 text-primary">Total ¥{{ total.toFixed(2) }}</div>
      </div>
      <v-btn
        color="primary"
        :disabled="disabled"
        :loading="loading"
        rounded="pill"
        @click="$emit('submit')"
      >
        Submit Order
      </v-btn>
    </div>
  </v-sheet>
</template>

<script setup>
  const props = defineProps({
    total: {
      type: Number,
      default: 0,
    },
    eta: {
      type: String,
      default: '30-40 min',
    },
    loading: {
      type: Boolean,
      default: false,
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  })
</script>
