<template>
  <v-card class="pa-4" elevation="2">
    <div class="text-subtitle-2 mb-2">{{ question.text }}</div>
    <v-radio-group :model-value="selected" @update:model-value="$emit('select', $event)">
      <v-radio v-for="option in question.options" :key="option" :label="option" :value="option" />
    </v-radio-group>
  </v-card>
</template>

<script setup>
  defineProps({
    question: {
      type: Object,
      required: true,
    },
    selected: {
      type: String,
      default: '',
    },
  })

  defineEmits(['select'])
</script>
