<template>
  <v-avatar class="bg-primary-lighten-5 text-primary" :size="size">
    <v-img v-if="avatar" :alt="name" :src="avatar" @error="onError" />
    <span v-else class="text-button">{{ initials }}</span>
  </v-avatar>
</template>

<script setup>
  import { computed, ref } from 'vue'

  const props = defineProps({
    name: {
      type: String,
      required: true,
    },
    avatar: {
      type: String,
      default: '',
    },
    size: {
      type: [Number, String],
      default: 48,
    },
  })

  const hasError = ref(false)

  const initials = computed(() => {
    if (!props.name) return '#'
    return props.name
      .split(' ')
      .map(part => part.charAt(0).toUpperCase())
      .join('')
      .slice(0, 2)
  })

  const name = computed(() => props.name)

  const avatar = computed(() => (hasError.value ? '' : props.avatar))

  function onError () {
    hasError.value = true
  }
</script>
