<template>
  <v-card class="qa-empty" variant="outlined">
    <v-card-text>
      <p class="qa-empty-title">{{ title }}</p>
      <p class="qa-empty-body">{{ body }}</p>
      <div v-if="$slots.actions" class="qa-empty-actions">
        <slot name="actions" />
      </div>
    </v-card-text>
  </v-card>
</template>

<script setup>
  defineProps({
    title: { type: String, default: 'No Data' },
    body: { type: String, default: 'Please select an item from the left, or reset mock.' },
  })
</script>

<style scoped>
.qa-empty {
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.92);
}

.qa-empty-title {
  margin: 0;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.qa-empty-body {
  margin: 8px 0 0;
  color: rgba(10, 31, 55, 0.68);
}

.qa-empty-actions {
  margin-top: 12px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
</style>
