<template>
  <v-card class="co-empty-card" variant="outlined">
    <v-card-text>
      <p class="co-empty-title">{{ title }}</p>
      <p class="co-empty-body">{{ body }}</p>
      <div v-if="$slots.actions" class="co-empty-actions">
        <slot name="actions" />
      </div>
    </v-card-text>
  </v-card>
</template>

<script setup>
  defineProps({
    title: { type: String, default: 'No Data' },
    body: { type: String, default: 'There is currently no content to display.' },
  })
</script>

<style scoped>
.co-empty-card {
  border-radius: 18px;
  border-color: rgba(61, 88, 74, 0.18);
  background: rgba(255, 255, 255, 0.92);
}

.co-empty-title {
  margin: 0;
  font-weight: 800;
  letter-spacing: -0.01em;
  color: rgba(31, 49, 40, 0.92);
}

.co-empty-body {
  margin: 8px 0 0;
  color: rgba(31, 49, 40, 0.66);
}

.co-empty-actions {
  margin-top: 12px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
</style>
