<template>
  <v-chip
    class="uo-pill"
    :class="toneClass"
    label
    :size="size"
    variant="flat"
  >
    <span aria-hidden="true" class="dot" />
    {{ status }}
  </v-chip>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    status: { type: String, default: '' },
    size: { type: String, default: 'small' },
  })

  const toneClass = computed(() => {
    const s = String(props.status || '')
    if (s === 'To Dispatch') return 'tone-wait'
    if (s === 'Dispatched') return 'tone-dispatched'
    if (s === 'Repair in progress') return 'tone-repair'
    if (s === 'Awaiting restoration') return 'tone-restore'
    if (s === 'Closed') return 'tone-closed'
    return 'tone-neutral'
  })
</script>

<style scoped>
.uo-pill {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(10, 18, 33, 0.72);
  color: rgba(240, 248, 255, 0.92);
  font-weight: 800;
  letter-spacing: 0.02em;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  margin-right: 8px;
  background: rgba(255, 255, 255, 0.4);
  box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.35) inset;
}

.tone-wait {
  border-color: rgba(255, 210, 74, 0.35);
  background: rgba(255, 210, 74, 0.12);
}
.tone-wait .dot { background: #ffd24a; }

.tone-dispatched {
  border-color: rgba(110, 231, 183, 0.32);
  background: rgba(110, 231, 183, 0.12);
}
.tone-dispatched .dot { background: #6ee7b7; }

.tone-repair {
  border-color: rgba(30, 227, 255, 0.32);
  background: rgba(30, 227, 255, 0.1);
}
.tone-repair .dot { background: #1ee3ff; }

.tone-restore {
  border-color: rgba(255, 115, 89, 0.34);
  background: rgba(255, 115, 89, 0.12);
}
.tone-restore .dot { background: #ff7359; }

.tone-closed {
  border-color: rgba(148, 163, 184, 0.35);
  background: rgba(148, 163, 184, 0.12);
  color: rgba(226, 232, 240, 0.82);
}
.tone-closed .dot { background: rgba(148, 163, 184, 0.95); }
</style>
