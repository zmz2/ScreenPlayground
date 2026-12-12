<template>
  <v-list-item
    class="contact-list-item"
    :subtitle="subtitle"
    :title="contact.name.full"
    @click="$emit('select', contact)"
  >
    <template #prepend>
      <ContactAvatar :avatar="contact.avatar" :name="contact.name.full" />
    </template>
    <template #append>
      <v-btn
        color="amber-darken-2"
        :icon="contact.favorite ? 'mdi-star' : 'mdi-star-outline'"
        variant="text"
        @click.stop="$emit('toggle-favorite', contact)"
      />
    </template>
    <template #subtitle>
      <div class="d-flex flex-wrap gap-2 align-center">
        <span class="text-body-2 text-medium-emphasis">{{ contact.company }}</span>
        <v-divider class="mx-1" vertical />
        <span class="text-body-2 text-medium-emphasis">{{ contact.title }}</span>
      </div>
      <div class="mt-2 d-flex flex-wrap align-center gap-1">
        <v-chip
          v-for="tag in contact.tags"
          :key="tag.id"
          :color="tag.color"
          size="x-small"
          variant="tonal"
        >
          {{ tag.name }}
        </v-chip>
      </div>
    </template>
  </v-list-item>
</template>

<script setup>
  import { computed } from 'vue'
  import ContactAvatar from '@/apps/contacts/components/ContactAvatar.vue'

  const props = defineProps({
    contact: {
      type: Object,
      required: true,
    },
  })

  defineEmits(['select', 'toggle-favorite'])

  const subtitle = computed(() => [props.contact.company, props.contact.title].filter(Boolean).join(' · '))
</script>

<style scoped>
.contact-list-item {
  border-bottom: 1px solid rgb(var(--v-theme-surface-variant));
}

.gap-1 {
  gap: 4px;
}

.gap-2 {
  gap: 8px;
}
</style>
