<template>
  <v-card class="merchant-card" flat rounded="xl" @click="$emit('click')">
    <v-img class="rounded" cover height="160" :src="merchant.cover" />
    <v-card-item class="py-3">
      <div class="d-flex align-center justify-space-between mb-1">
        <div>
          <div class="text-subtitle-1 font-weight-bold">{{ merchant.name }}</div>
          <div class="text-body-2 text-medium-emphasis">{{ merchant.subtitle }}</div>
        </div>
        <v-chip v-if="!merchant.open" color="grey-lighten-2" size="small">Closed</v-chip>
      </div>
      <div class="d-flex align-center text-body-2 text-medium-emphasis mb-2">
        <v-icon class="me-1 text-warning" icon="mdi-star" size="18" />
        <span>{{ merchant.rating }}</span>
        <v-divider class="mx-2" vertical />
        <span>Monthly sales {{ merchant.monthlySales }}</span>
        <v-divider class="mx-2" vertical />
        <span>{{ merchant.price.average }}</span>
      </div>
      <div class="d-flex flex-wrap gap-2 text-body-2 text-medium-emphasis mb-2">
        <span>Min order ¥{{ merchant.price.minOrder }}</span>
        <span>Delivery fee ¥{{ merchant.delivery.fee }}</span>
        <span>~ {{ merchant.delivery.eta }} min</span>
        <span>{{ merchant.distance }}km</span>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <v-chip
          v-for="badge in merchant.badges"
          :key="badge"
          color="primary"
          size="small"
          variant="tonal"
        >
          {{ badge }}
        </v-chip>
      </div>
    </v-card-item>
    <v-card-actions class="px-4 pb-4 pt-0">
      <v-chip
        v-for="tag in merchant.tags"
        :key="tag"
        class="me-2 mb-1"
        color="secondary"
        size="small"
        variant="tonal"
      >
        {{ tag }}
      </v-chip>
    </v-card-actions>
  </v-card>
</template>

<script setup>
  const props = defineProps({
    merchant: {
      type: Object,
      required: true,
    },
  })
</script>

<style scoped>
.merchant-card {
  cursor: pointer;
  transition: transform 0.2s ease;
}

.merchant-card:hover {
  transform: translateY(-2px);
}
</style>
