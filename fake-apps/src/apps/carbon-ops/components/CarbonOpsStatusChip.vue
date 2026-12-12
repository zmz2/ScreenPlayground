<template>
  <v-chip
    class="co-status"
    :class="`co-status--${tone}`"
    label
    size="small"
    variant="tonal"
  >
    {{ label }}
  </v-chip>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    value: { type: String, default: '' },
  })

  const label = computed(() => String(props.value || '-'))

  const tone = computed(() => {
    const v = String(props.value || '')
    if (['Verified', 'Archived', 'Approved'].includes(v)) return 'success'
    if (['Pending Correction', 'Rejected', 'Rejected'].includes(v)) return 'danger'
    if (['Pending Evidence'].includes(v)) return 'info'
    if (['Under Review', 'Correcting', 'Pending Verification', 'Pending Approval', 'Pending Archive', 'Under Rectification', 'Pending Rectification'].includes(v)) return 'warning'
    return 'muted'
  })
</script>

<style scoped>
.co-status {
  border: 1px solid rgba(61, 88, 74, 0.16);
  color: rgba(31, 49, 40, 0.84);
}

.co-status--success {
  border-color: rgba(47, 111, 78, 0.28);
  color: #2f6f4e;
}

.co-status--warning {
  border-color: rgba(176, 122, 0, 0.26);
  color: #8a5c00;
}

.co-status--danger {
  border-color: rgba(160, 36, 36, 0.26);
  color: #a02424;
}

.co-status--info {
  border-color: rgba(30, 108, 155, 0.26);
  color: #1e6c9b;
}

.co-status--muted {
  border-color: rgba(61, 88, 74, 0.14);
  color: rgba(31, 49, 40, 0.68);
}
</style>
