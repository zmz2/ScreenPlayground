<template>
  <v-card class="pa-4" rounded="xl" variant="tonal">
    <div class="d-flex justify-space-between align-center mb-2">
      <div class="text-subtitle-1 font-weight-bold">Delivery Address</div>
      <v-btn prepend-icon="mdi-map-marker" size="small" variant="text">Locate</v-btn>
    </div>
    <v-item-group v-model="modelValue" mandatory>
      <v-item
        v-for="address in addresses"
        :key="address.id"
        :value="address.id"
      >
        <template #default="{ isSelected, toggle }">
          <v-sheet
            :class="['pa-4 mb-3 rounded-lg address-item', { 'text-on-primary': isSelected }]"
            :color="isSelected ? 'primary' : undefined"
            @click="toggle"
          >
            <div class="d-flex align-center justify-space-between">
              <div>
                <div class="text-subtitle-2 font-weight-medium">{{ address.label }}</div>
                <div class="text-body-2">{{ address.contact }}</div>
              </div>
              <v-chip v-if="address.tag" size="x-small" variant="flat">{{ address.tag }}</v-chip>
            </div>
            <div class="text-body-2 text-medium-emphasis mt-1">{{ address.detail }}</div>
          </v-sheet>
        </template>
      </v-item>
    </v-item-group>
    <v-btn block color="primary" prepend-icon="mdi-plus" variant="outlined">Add New Address</v-btn>
  </v-card>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    addresses: {
      type: Array,
      default: () => [],
    },
    modelValue: {
      type: String,
      default: '',
    },
  })

  const emit = defineEmits(['update:modelValue'])

  const modelValue = computed({
    get: () => props.modelValue,
    set: value => emit('update:modelValue', value),
  })
</script>

<style scoped>
.address-item {
  cursor: pointer;
}
</style>
