<template>
  <v-card class="pa-4" elevation="2">
    <div class="text-subtitle-1 font-weight-bold mb-2">Logistics Progress</div>
    <v-chip class="mb-2" color="primary" size="small" variant="tonal">Current: {{ currentStateLabel }}</v-chip>
    <v-timeline align="start" density="compact">
      <v-timeline-item v-for="(item, index) in items" :key="index" dot-color="primary">
        <v-tooltip location="top" :text="getStatusTooltip(item.status)">
          <template #activator="{ props }">
            <div v-bind="props" class="text-body-2 font-weight-medium status-item">{{ item.status }}</div>
          </template>
        </v-tooltip>
        <div v-if="item.packageId" class="text-caption">Package: {{ item.packageId }}</div>
        <div class="text-caption text-medium-emphasis">{{ item.time }}</div>
        <div class="text-caption">{{ item.desc }}</div>
        <div v-if="item.nextStep" class="text-caption text-primary">Next: {{ item.nextStep }}</div>
      </v-timeline-item>
    </v-timeline>
  </v-card>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    items: {
      type: Array,
      default: () => [],
    },
    currentState: {
      type: String,
      default: '',
    },
  })

  const currentStateLabel = computed(() => {
    if (props.currentState) return props.currentState
    return props.items[0]?.status || 'Pending'
  })

  function getStatusTooltip (status) {
    const tooltipMap = {
      'Picked up': 'Merchant received the return, inspecting now',
      'Refunding': 'Refund approved, funds being returned',
      'Completed': 'Return process completed',
      'Cancelled': 'User cancelled the return request',
      'Waiting pickup': 'Waiting for courier to pick up',
      'In transit': 'Item returning to merchant',
      'Merchant received': 'Merchant confirmed receipt of return',
    }
    return tooltipMap[status] || 'View status details'
  }

</script>

<style scoped>
.status-item {
  cursor: help;
}
</style>
