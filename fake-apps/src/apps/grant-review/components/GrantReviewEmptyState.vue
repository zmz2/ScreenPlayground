<template>
  <div class="gr-empty">
    <div aria-hidden="true" class="gr-empty-illustration">
      <svg class="gr-empty-icon" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <!-- Document base -->
        <rect
          fill="none"
          height="42"
          opacity="0.3"
          rx="3"
          stroke="currentColor"
          stroke-width="1.5"
          width="32"
          x="14"
          y="8"
        />
        <!-- Document lines -->
        <line
          opacity="0.4"
          stroke="currentColor"
          stroke-width="1.5"
          x1="20"
          x2="40"
          y1="20"
          y2="20"
        />
        <line
          opacity="0.35"
          stroke="currentColor"
          stroke-width="1.5"
          x1="20"
          x2="38"
          y1="27"
          y2="27"
        />
        <line
          opacity="0.3"
          stroke="currentColor"
          stroke-width="1.5"
          x1="20"
          x2="36"
          y1="34"
          y2="34"
        />
        <line
          opacity="0.25"
          stroke="currentColor"
          stroke-width="1.5"
          x1="20"
          x2="32"
          y1="41"
          y2="41"
        />
        <!-- Stamp circle -->
        <circle
          cx="40"
          cy="42"
          fill="none"
          opacity="0.5"
          r="10"
          stroke="currentColor"
          stroke-width="1.5"
        />
        <circle
          cx="40"
          cy="42"
          fill="none"
          opacity="0.35"
          r="7"
          stroke="currentColor"
          stroke-width="1"
        />
        <!-- Checkmark in stamp -->
        <polyline
          fill="none"
          opacity="0.7"
          points="36,42 39,45 45,39"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="1.5"
        />
        <!-- Review badge -->
        <circle
          cx="22"
          cy="50"
          fill="none"
          opacity="0.4"
          r="8"
          stroke="currentColor"
          stroke-width="1.5"
        />
        <circle
          cx="22"
          cy="50"
          fill="none"
          opacity="0.3"
          r="5"
          stroke="currentColor"
          stroke-width="1"
        />
        <!-- Star in review badge -->
        <polygon fill="currentColor" opacity="0.5" points="22,46 22.6,49 25.5,49 23,51 24,54 22,52 20,54 21,51 18.5,49 21.4,49" />
      </svg>
    </div>
    <div class="gr-empty-main">
      <p class="gr-empty-title">{{ title }}</p>
      <p class="gr-empty-body">{{ body }}</p>
      <div v-if="$slots.actions" class="gr-empty-actions">
        <slot name="actions" />
      </div>
    </div>
  </div>
</template>

<script setup>
  defineProps({
    title: { type: String, default: 'No Data' },
    body: { type: String, default: 'No items to display under current conditions.' },
  })
</script>

<style scoped>
.gr-empty {
  display: flex;
  gap: 16px;
  padding: 16px 16px;
  border: 1px dashed rgba(190, 154, 82, 0.4);
  border-radius: 18px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.72), rgba(247, 248, 252, 0.64));
  align-items: center;
}

.gr-empty-illustration {
  flex-shrink: 0;
  width: 56px;
  height: 56px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(190, 154, 82, 0.3);
  background: radial-gradient(circle at 30% 30%, rgba(190, 154, 82, 0.18), rgba(12, 26, 56, 0.04));
  color: rgba(190, 154, 82, 0.9);
}

.gr-empty-icon {
  width: 40px;
  height: 40px;
}

.gr-empty-main {
  min-width: 0;
}

.gr-empty-title {
  margin: 0;
  font-weight: 720;
  color: rgba(11, 27, 58, 0.92);
  letter-spacing: -0.01em;
}

.gr-empty-body {
  margin: 6px 0 0;
  color: rgba(10, 24, 56, 0.72);
  line-height: 1.55;
}

.gr-empty-actions {
  margin-top: 10px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
</style>
