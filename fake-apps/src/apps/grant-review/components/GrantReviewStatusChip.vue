<template>
  <v-chip
    class="gr-chip"
    :class="toneClass"
    label
    size="small"
    variant="tonal"
  >
    <span class="gr-chip-text">{{ value || '-' }}</span>
  </v-chip>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    value: { type: String, default: '' },
  })

  const toneClass = computed(() => {
    const v = String(props.value || '')
    if (['Passed', 'Published', 'Confirmed', 'Closed', 'Submitted'].includes(v)) return 'tone-ok'
    if (['Returned for Revision', 'Pending', 'Drafting', 'Under Review'].includes(v)) return 'tone-warn'
    if (['Not Accepted', 'Rejected'].includes(v)) return 'tone-bad'
    if (['Assigned'].includes(v)) return 'tone-info'
    return 'tone-neutral'
  })
</script>

<style scoped>
.gr-chip {
  border: 1px solid rgba(190, 154, 82, 0.28);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.9), rgba(245, 246, 252, 0.88));
  color: rgba(11, 27, 58, 0.9);
  transition: box-shadow 0.2s ease, transform 0.2s ease;
}

.gr-chip:hover {
  box-shadow: 0 2px 8px rgba(17, 43, 86, 0.1);
  transform: translateY(-1px);
}

.gr-chip-text {
  font-weight: 650;
  letter-spacing: 0.01em;
}

.tone-neutral {
  border-color: rgba(190, 154, 82, 0.24);
}

.tone-ok {
  border-color: rgba(34, 160, 120, 0.4);
  background: linear-gradient(180deg, rgba(239, 252, 248, 0.95), rgba(237, 250, 245, 0.92));
  color: rgba(20, 100, 70, 0.92);
}

.tone-warn {
  border-color: rgba(190, 154, 82, 0.48);
  background: linear-gradient(180deg, rgba(255, 251, 239, 0.95), rgba(251, 247, 232, 0.92));
  color: rgba(130, 95, 20, 0.92);
}

.tone-bad {
  border-color: rgba(175, 64, 64, 0.42);
  background: linear-gradient(180deg, rgba(255, 243, 243, 0.95), rgba(252, 241, 241, 0.92));
  color: rgba(140, 40, 40, 0.92);
}

.tone-info {
  border-color: rgba(54, 114, 210, 0.4);
  background: linear-gradient(180deg, rgba(240, 246, 255, 0.95), rgba(235, 243, 255, 0.92));
  color: rgba(40, 80, 160, 0.92);
}
</style>
