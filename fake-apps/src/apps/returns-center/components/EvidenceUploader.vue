<template>
  <v-card class="pa-4" elevation="1">
    <div class="text-subtitle-2 mb-2">Instructions / Evidence</div>
    <v-textarea v-model="text" density="comfortable" label="Additional Notes" />
    <v-btn color="primary" size="small" variant="tonal" @click="add">Add</v-btn>
    <div class="mt-2 text-caption text-medium-emphasis">
      {{ evidences.length }} item(s) added
    </div>
    <v-chip v-for="(item, index) in evidences" :key="index" class="mr-2 mt-2" size="x-small">
      {{ item }}
    </v-chip>
  </v-card>
</template>

<script setup>
  import { ref } from 'vue'

  const props = defineProps({
    evidences: {
      type: Array,
      default: () => [],
    },
  })

  const emit = defineEmits(['add'])
  const text = ref('')

  function add () {
    emit('add', text.value)
    text.value = ''
  }
</script>
