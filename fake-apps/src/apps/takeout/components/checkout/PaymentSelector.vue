<template>
  <v-card class="pa-4" rounded="xl" variant="tonal">
    <div class="text-subtitle-1 font-weight-bold mb-3">Payment Method</div>
    <v-radio-group v-model="modelValue">
      <v-radio label="Online Payment" prepend-icon="mdi-credit-card-outline" value="online" />
      <v-radio label="Cash on Delivery" prepend-icon="mdi-wallet-outline" value="cod" />
    </v-radio-group>
  </v-card>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    modelValue: {
      type: String,
      default: 'online',
    },
  })

  const emit = defineEmits(['update:modelValue'])

  const modelValue = computed({
    get: () => props.modelValue,
    set: value => emit('update:modelValue', value),
  })
</script>
