<template>
  <v-chip
    class="qa-chip"
    :color="tone.color"
    label
    size="small"
    :variant="tone.variant"
  >
    {{ label }}
  </v-chip>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    value: { type: String, default: '' },
  })

  const label = computed(() => String(props.value || ''))

  const tone = computed(() => {
    const v = label.value
    const map = {
      'Draft': { color: 'blue-grey', variant: 'tonal' },
      'Submitted': { color: 'blue', variant: 'tonal' },
      'Assigned': { color: 'indigo', variant: 'tonal' },
      'In Progress': { color: 'deep-purple', variant: 'tonal' },
      'Pending Verification': { color: 'teal', variant: 'tonal' },
      'Verified': { color: 'green', variant: 'tonal' },
      'Closed': { color: 'grey', variant: 'tonal' },
      'In Progress': { color: 'blue', variant: 'tonal' },
      'Pending Start': { color: 'blue-grey', variant: 'tonal' },
      'Completed': { color: 'green', variant: 'tonal' },
      'Draft': { color: 'blue-grey', variant: 'tonal' },
      'Under Review': { color: 'indigo', variant: 'tonal' },
      'Approved': { color: 'green', variant: 'tonal' },
      'Rejected': { color: 'red', variant: 'tonal' },
      'PASS': { color: 'green', variant: 'tonal' },
      'FAIL': { color: 'red', variant: 'tonal' },
      'NA': { color: 'blue-grey', variant: 'tonal' },
    }
    return map[v] || { color: 'blue-grey', variant: 'outlined' }
  })
</script>

<style scoped>
.qa-chip {
  border-radius: 999px;
  font-weight: 650;
  letter-spacing: 0.02em;
}
</style>
