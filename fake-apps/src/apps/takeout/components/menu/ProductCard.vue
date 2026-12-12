<template>
  <v-card class="mb-4" flat rounded="xl">
    <div class="d-flex">
      <v-img
        class="ma-4 rounded-lg"
        cover
        height="108"
        :src="product.image"
        width="108"
      />
      <div class="flex-grow-1 py-4 pe-4">
        <div class="text-subtitle-2 font-weight-bold mb-1">{{ product.name }}</div>
        <div class="text-body-2 text-medium-emphasis mb-1">{{ product.subtitle }}</div>
        <div class="text-caption text-disabled mb-2">
          Monthly sales {{ product.monthlySales }} | Rating {{ product.rating }}%
        </div>
        <div class="d-flex align-center flex-wrap gap-1 mb-2">
          <v-chip
            v-for="tag in product.flavorTags"
            :key="tag"
            color="secondary"
            size="x-small"
            variant="tonal"
          >
            {{ tag }}
          </v-chip>
        </div>
        <div class="d-flex align-center justify-space-between">
          <div class="text-h6 text-primary">¥{{ product.skus[0].price }}</div>
          <v-btn color="primary" rounded="pill" size="small" @click="$emit('add')">
            Select Spec
          </v-btn>
        </div>
      </div>
    </div>
  </v-card>
</template>

<script setup>
  const props = defineProps({
    product: {
      type: Object,
      required: true,
    },
  })
</script>

<style scoped>
.gap-1 {
  gap: 4px;
}
</style>
