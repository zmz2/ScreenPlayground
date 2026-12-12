<template>
  <div class="d-flex align-center flex-wrap gap-2">
    <v-chip-group
      v-model="localSort"
      class="flex-grow-1"
      color="primary"
      column
      selected-class="text-primary"
    >
      <v-chip v-for="item in sorts" :key="item.value" :value="item.value" variant="outlined">{{ item.label }}</v-chip>
    </v-chip-group>
    <v-btn
      color="primary"
      prepend-icon="mdi-tune"
      variant="outlined"
      @click="filterDialog = true"
    >
      Filter
    </v-btn>

    <v-dialog v-model="filterDialog" max-width="360">
      <v-card>
        <v-card-title class="text-subtitle-1">Filter Conditions</v-card-title>
        <v-divider />
        <v-card-text>
          <div class="text-body-2 text-medium-emphasis mb-2">Delivery Fee</div>
          <v-slider
            v-model="filters.deliveryFee"
            :max="8"
            :min="0"
            :step="0.5"
            thumb-label
          />
          <div class="text-body-2 text-medium-emphasis mb-2">Min Order</div>
          <v-slider
            v-model="filters.minOrder"
            :max="60"
            :min="0"
            :step="5"
            thumb-label
          />
          <div class="text-body-2 text-medium-emphasis mb-2">Rating</div>
          <v-radio-group v-model="filters.rating">
            <v-radio label="Any" :value="null" />
            <v-radio label="4.5+" :value="4.5" />
            <v-radio label="4.7+" :value="4.7" />
          </v-radio-group>
          <v-switch v-model="filters.open" color="primary" hide-details label="Open Now" />
        </v-card-text>
        <v-card-actions class="justify-space-between">
          <v-btn variant="text" @click="onReset">Reset</v-btn>
          <v-btn color="primary" @click="onConfirm">Apply</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
  import { reactive, ref, watch } from 'vue'

  const props = defineProps({
    sort: {
      type: String,
      default: 'composite',
    },
    value: {
      type: Object,
      default: () => ({}),
    },
  })

  const emit = defineEmits(['update:sort', 'change'])

  const filterDialog = ref(false)
  const localSort = ref(props.sort)

  const sorts = [
    { label: 'Recommended', value: 'composite' },
    { label: 'Nearest', value: 'distance' },
    { label: 'Top Sales', value: 'sales' },
    { label: 'Top Rated', value: 'rating' },
    { label: 'Fastest', value: 'eta' },
    { label: 'Price Low-High', value: 'price' },
  ]

  const filters = reactive({
    deliveryFee: props.value.deliveryFee ?? null,
    minOrder: props.value.minOrder ?? null,
    rating: props.value.rating ?? null,
    open: props.value.open ?? true,
  })

  watch(
    () => props.sort,
    value => {
      localSort.value = value
    },
  )

  watch(localSort, value => emit('update:sort', value))

  function onReset () {
    filters.deliveryFee = null
    filters.minOrder = null
    filters.rating = null
    filters.open = true
    emit('change', { ...filters })
    filterDialog.value = false
  }

  function onConfirm () {
    emit('change', { ...filters })
    filterDialog.value = false
  }
</script>

<style scoped>
.gap-2 {
  gap: 8px;
}
</style>
