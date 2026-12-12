<template>
  <v-card
    class="mf-kpi"
    :class="`mf-kpi--${tone}`"
    elevation="0"
    rounded="xl"
    @click="emit('click')"
  >
    <v-card-text class="mf-kpi__body">
      <div class="mf-kpi__top">
        <div class="mf-kpi__label">{{ label }}</div>
        <v-icon v-if="icon" class="mf-kpi__icon" :icon="icon" />
      </div>
      <div class="mf-kpi__value">{{ value }}</div>
      <div class="mf-kpi__hint">{{ hint }}</div>
    </v-card-text>
  </v-card>
</template>

<script setup>
  defineProps({
    label: { type: String, default: '' },
    value: { type: String, default: '' },
    hint: { type: String, default: '' },
    icon: { type: String, default: '' },
    tone: { type: String, default: 'primary' }, // primary | warning
  })

  const emit = defineEmits(['click'])
</script>

<style scoped>
.mf-kpi {
  cursor: pointer;
  border: 1px solid rgba(17, 24, 39, 0.1);
  background:
    radial-gradient(700px 160px at 18% 0%, rgba(30, 136, 229, 0.18), transparent 62%),
    radial-gradient(700px 160px at 82% 100%, rgba(0, 229, 255, 0.10), transparent 55%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(248, 250, 252, 0.9));
  transition: transform 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
}

.mf-kpi:hover {
  transform: translateY(-1px);
  border-color: rgba(30, 136, 229, 0.28);
  box-shadow: 0 12px 30px rgba(2, 6, 23, 0.08);
}

.mf-kpi--warning {
  background:
    radial-gradient(680px 150px at 22% 0%, rgba(255, 143, 0, 0.18), transparent 62%),
    radial-gradient(700px 160px at 82% 100%, rgba(30, 136, 229, 0.10), transparent 55%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(255, 251, 235, 0.92));
}

.mf-kpi__body {
  padding: 16px 16px 14px;
}

.mf-kpi__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
}

.mf-kpi__label {
  font-size: 12px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: rgba(17, 24, 39, 0.58);
}

.mf-kpi__icon {
  color: rgba(30, 136, 229, 0.9);
}

.mf-kpi--warning .mf-kpi__icon {
  color: rgba(255, 143, 0, 0.95);
}

.mf-kpi__value {
  font-size: 28px;
  font-weight: 800;
  color: rgba(17, 24, 39, 0.94);
  line-height: 1.1;
  margin-bottom: 4px;
}

.mf-kpi__hint {
  font-size: 12px;
  color: rgba(17, 24, 39, 0.62);
}
</style>
