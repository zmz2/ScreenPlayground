<template>
  <v-card class="pa-4" elevation="1">
    <div class="text-subtitle-2 mb-2">Dropoff Method</div>
    <v-radio-group :model-value="value" @update:model-value="$emit('update', $event)">
      <v-radio v-for="item in options" :key="item" :label="item" :value="item" />
    </v-radio-group>
  </v-card>
</template>

<script setup>
  defineProps({
    value: {
      type: String,
      default: '',
    },
    options: {
      type: Array,
      default: () => [],
    },
  })

  defineEmits(['update'])
</script>
