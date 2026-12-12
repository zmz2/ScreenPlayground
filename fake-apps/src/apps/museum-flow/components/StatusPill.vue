<template>
  <span class="mf-pill" :class="`mf-pill--${tone}`">
    <span aria-hidden="true" class="dot" />
    <span class="label"><slot /></span>
  </span>
</template>

<script setup>
  defineProps({
    tone: { type: String, default: 'info' }, // info | ok | warning | critical
  })
</script>

<style scoped>
.mf-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border-radius: 999px;
  padding: 6px 10px;
  border: 1px solid rgba(17, 24, 39, 0.12);
  background: rgba(255, 255, 255, 0.9);
  font-size: 12px;
  line-height: 1;
  color: rgba(17, 24, 39, 0.82);
  user-select: none;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 99px;
  background: var(--mf-info);
  box-shadow: 0 0 0 3px rgba(30, 136, 229, 0.12);
}

.mf-pill--ok .dot {
  background: #16a34a;
  box-shadow: 0 0 0 3px rgba(22, 163, 74, 0.12);
}

.mf-pill--warning .dot {
  background: var(--mf-warn);
  box-shadow: 0 0 0 3px rgba(255, 143, 0, 0.18);
}

.mf-pill--critical .dot {
  background: #ef4444;
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.16);
}
</style>
