<template>
  <div class="d-flex flex-column gap-3">
    <v-skeleton-loader
      v-for="n in count"
      :key="n"
      class="rounded-xl"
      type="image, article"
    />
  </div>
</template>

<script setup>
  const props = defineProps({
    count: {
      type: Number,
      default: 3,
    },
  })
</script>

<style scoped>
.gap-3 {
  gap: 12px;
}
</style>
