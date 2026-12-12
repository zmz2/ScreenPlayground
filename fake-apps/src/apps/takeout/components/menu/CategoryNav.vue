<template>
  <v-list class="category-nav" density="compact" nav>
    <v-list-item
      v-for="category in categories"
      :key="category.id"
      :active="category.id === modelValue"
      :title="category.name"
      @click="$emit('update:modelValue', category.id)"
    />
  </v-list>
</template>

<script setup>
  const props = defineProps({
    categories: {
      type: Array,
      default: () => [],
    },
    modelValue: {
      type: String,
      default: '',
    },
  })
</script>

<style scoped>
.category-nav {
  max-height: 70vh;
  overflow-y: auto;
  border-radius: 16px;
  background-color: rgba(255, 255, 255, 0.85);
}
</style>
