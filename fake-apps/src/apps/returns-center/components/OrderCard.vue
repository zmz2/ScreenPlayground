<template>
  <v-card class="pa-3" elevation="1">
    <div class="d-flex justify-space-between align-start">
      <div>
        <div class="text-subtitle-2 font-weight-bold">Order {{ order.id }}</div>
        <div class="text-caption text-medium-emphasis">Status: {{ order.status }}</div>
        <div class="text-caption text-medium-emphasis">Delivered: {{ order.deliveredAt }}</div>
        <div class="text-caption">Return deadline: {{ order.returnDeadline }}</div>
      </div>
      <v-btn color="primary" size="small" variant="tonal" @click="$emit('select', order.id)">
        Apply for Return
      </v-btn>
    </div>
  </v-card>
</template>

<script setup>
  defineProps({
    order: {
      type: Object,
      required: true,
    },
  })

  defineEmits(['select'])
</script>
