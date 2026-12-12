<template>
  <v-sheet class="text-center py-12 px-6" color="surface">
    <v-icon class="text-medium-emphasis" icon="mdi-account-question" size="64" />
    <div class="text-h6 mt-4 mb-2">{{ title }}</div>
    <div class="text-body-2 text-medium-emphasis mb-6">{{ subtitle }}</div>
    <slot />
  </v-sheet>
</template>

<script setup>
  const props = defineProps({
    title: {
      type: String,
      default: 'No contacts',
    },
    subtitle: {
      type: String,
      default: 'Try changing filter conditions or create a new contact.',
    },
  })
</script>
