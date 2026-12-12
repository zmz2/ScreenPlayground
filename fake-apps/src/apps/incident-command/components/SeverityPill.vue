<template>
  <v-chip
    class="ic-severity"
    :class="`tone-${tone}`"
    size="small"
    variant="flat"
  >
    <span class="icon-wrap">
      <!-- Level I: Warning triangle icon -->
      <svg v-if="tone === 'danger'" class="sev-icon" fill="none" viewBox="0 0 16 16">
        <path
          d="M8 2L14 13H2L8 2Z"
          fill="rgba(255,80,80,0.25)"
          stroke="currentColor"
          stroke-linejoin="round"
          stroke-width="1.5"
        />
        <line
          stroke="currentColor"
          stroke-linecap="round"
          stroke-width="1.5"
          x1="8"
          x2="8"
          y1="6"
          y2="9"
        />
        <circle cx="8" cy="11" fill="currentColor" r="0.75" />
      </svg>
      <!-- Level II: Exclamation mark -->
      <svg v-else-if="tone === 'warning'" class="sev-icon" fill="none" viewBox="0 0 16 16">
        <circle
          cx="8"
          cy="8"
          fill="rgba(255,140,60,0.2)"
          r="6"
          stroke="currentColor"
          stroke-width="1.5"
        />
        <line
          stroke="currentColor"
          stroke-linecap="round"
          stroke-width="1.5"
          x1="8"
          x2="8"
          y1="5"
          y2="9"
        />
        <circle cx="8" cy="11" fill="currentColor" r="0.75" />
      </svg>
      <!-- Level III: Double dash -->
      <svg v-else-if="tone === 'amber'" class="sev-icon" fill="none" viewBox="0 0 16 16">
        <rect
          fill="currentColor"
          height="2"
          opacity="0.8"
          rx="1"
          width="10"
          x="3"
          y="6"
        />
        <rect
          fill="currentColor"
          height="2"
          opacity="0.5"
          rx="1"
          width="10"
          x="3"
          y="9"
        />
      </svg>
      <!-- Level IV: Dot -->
      <span v-else class="icon-dot" />
    </span>
    <span class="code">{{ level }}</span>
    <span class="label">{{ label }}</span>
  </v-chip>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    level: { type: String, default: 'IV' },
  })

  const tone = computed(() => {
    const lv = String(props.level || '').toUpperCase()
    if (lv === 'I') return 'danger'
    if (lv === 'II') return 'warning'
    if (lv === 'III') return 'amber'
    return 'muted'
  })

  const label = computed(() => {
    const lv = String(props.level || '').toUpperCase()
    if (lv === 'I') return 'Extremely Severe'
    if (lv === 'II') return 'Severe'
    if (lv === 'III') return 'Moderate'
    return 'General'
  })
</script>

<style scoped>
.ic-severity {
  border-radius: 999px;
  font-weight: 800;
  letter-spacing: 0.02em;
  border: 2px solid;
  transition: box-shadow 200ms ease, transform 200ms ease, background 200ms ease;
  cursor: default;
  min-height: 28px;
}

.ic-severity:hover {
  transform: scale(1.06);
}

.icon-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  margin-right: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

.sev-icon {
  width: 14px;
  height: 14px;
  color: inherit;
}

.icon-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.code {
  font-variant-numeric: tabular-nums;
  margin-right: 6px;
  font-weight: 900;
}

.label {
  font-weight: 700;
}

.tone-danger {
  background: linear-gradient(135deg, rgba(220, 38, 38, 1), rgba(120, 8, 8, 1));
  color: #fff;
  box-shadow: 0 0 50px rgba(220, 38, 38, 0.9), 0 0 100px rgba(255, 60, 60, 0.4), inset 0 1px 0 rgba(255, 220, 220, 0.5);
  border-color: rgba(255, 120, 120, 1);
}

.tone-danger .icon-wrap {
  background: rgba(255, 80, 80, 0.6);
  box-shadow: 0 0 24px rgba(255, 80, 80, 0.9);
}

.tone-danger .sev-icon {
  color: #fff;
}

.tone-warning {
  background: linear-gradient(135deg, rgba(220, 80, 20, 1), rgba(160, 50, 10, 0.98));
  color: #fff;
  box-shadow: 0 0 40px rgba(255, 130, 40, 0.6), inset 0 1px 0 rgba(255, 210, 160, 0.4);
  border-color: rgba(255, 160, 90, 0.95);
}

.tone-warning .icon-wrap {
  background: rgba(255, 150, 70, 0.4);
  box-shadow: 0 0 18px rgba(255, 150, 70, 0.6);
}

.tone-warning .sev-icon {
  color: #fff;
}

.tone-amber {
  background: linear-gradient(135deg, rgba(255, 198, 80, 0.9), rgba(200, 155, 40, 0.8));
  color: #5a3800;
  box-shadow: 0 0 20px rgba(255, 198, 80, 0.4), inset 0 1px 0 rgba(255, 230, 180, 0.3);
  border-color: rgba(255, 210, 120, 0.85);
}

.tone-amber .icon-wrap {
  background: rgba(255, 230, 160, 0.35);
  box-shadow: 0 0 8px rgba(255, 200, 80, 0.3);
}

.tone-amber .sev-icon {
  color: #5a3800;
}

.tone-muted {
  background: rgba(40, 70, 100, 0.6);
  border-color: rgba(80, 120, 160, 0.6);
  color: rgba(230, 245, 255, 1);
  box-shadow: 0 0 12px rgba(80, 130, 180, 0.2), inset 0 1px 0 rgba(150, 190, 220, 0.2);
}

.tone-muted .icon-dot {
  background: rgba(180, 220, 255, 0.9);
}
</style>
