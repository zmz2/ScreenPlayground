<template>
  <v-text-field
    v-model="model"
    clearable
    density="comfortable"
    hide-details
    placeholder="Search stores, dishes"
    prepend-inner-icon="mdi-magnify"
    variant="outlined"
    @keyup.enter="$emit('submit')"
  />
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    modelValue: {
      type: String,
      default: '',
    },
  })

  const emit = defineEmits(['update:modelValue', 'submit'])

  const model = computed({
    get: () => props.modelValue,
    set: value => emit('update:modelValue', value),
  })
</script>
