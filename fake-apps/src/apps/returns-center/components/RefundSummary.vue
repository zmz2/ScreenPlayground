<template>
  <v-card class="pa-3" elevation="1">
    <div class="text-subtitle-2 font-weight-bold mb-1">Refund Summary</div>
    <div class="text-body-2 mb-1">Items selected: {{ count }}</div>
    <div class="text-body-2 mb-1">Est. refund: ¥{{ total }}</div>
    <div class="text-caption text-medium-emphasis">Arrival time subject to platform review</div>
    <div v-if="explain" class="mt-2">
      <div class="text-caption">Refund destination: {{ explain.destination }}</div>
      <div class="text-caption">Est. arrival: {{ explain.eta }}</div>
      <div class="text-caption">Delay reason: {{ explain.delayReason }}</div>
      <v-btn
        color="secondary"
        data-testid="returns-ack-refund-explain"
        size="x-small"
        variant="text"
        @click="$emit('ack')"
      >
        Understood
      </v-btn>
      <v-chip v-if="ackedCount > 0" color="success" size="x-small" variant="tonal">Acknowledged {{ ackedCount }}x</v-chip>
    </div>
  </v-card>
</template>

<script setup>
  defineProps({
    count: {
      type: Number,
      default: 0,
    },
    total: {
      type: Number,
      default: 0,
    },
    explain: {
      type: Object,
      default: null,
    },
    ackedCount: {
      type: Number,
      default: 0,
    },
  })

  defineEmits(['ack'])
</script>
