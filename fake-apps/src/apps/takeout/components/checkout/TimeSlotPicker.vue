<template>
  <v-card class="pa-4" rounded="xl" variant="tonal">
    <div class="text-subtitle-1 font-weight-bold mb-3">Delivery & Time</div>
    <v-btn-toggle
      v-model="deliveryType"
      class="mb-4"
      color="primary"
      rounded="pill"
      variant="outlined"
    >
      <v-btn value="immediate">Deliver Now</v-btn>
      <v-btn value="reserve">Schedule</v-btn>
    </v-btn-toggle>
    <v-expand-transition>
      <div v-if="deliveryType === 'reserve'">
        <v-select
          v-model="reserveSlot"
          hide-details
          :items="slots"
          label="Scheduled Time Slot"
          variant="outlined"
        />
      </div>
    </v-expand-transition>
    <v-textarea
      v-model="riderNote"
      class="mt-4"
      label="Message to Rider"
      rows="2"
      variant="outlined"
    />
  </v-card>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    deliveryType: {
      type: String,
      default: 'immediate',
    },
    reserveSlot: {
      type: String,
      default: null,
    },
    riderNote: {
      type: String,
      default: '',
    },
    slots: {
      type: Array,
      default: () => [
        '12:00-12:30',
        '12:30-13:00',
        '13:00-13:30',
        'Evening 18:00-18:30',
      ],
    },
  })

  const emit = defineEmits(['update:deliveryType', 'update:reserveSlot', 'update:riderNote'])

  const deliveryType = computed({
    get: () => props.deliveryType,
    set: value => emit('update:deliveryType', value),
  })

  const reserveSlot = computed({
    get: () => props.reserveSlot,
    set: value => emit('update:reserveSlot', value),
  })

  const riderNote = computed({
    get: () => props.riderNote,
    set: value => emit('update:riderNote', value),
  })
</script>
