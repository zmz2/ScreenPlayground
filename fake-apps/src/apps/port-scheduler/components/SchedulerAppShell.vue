<template>
  <PortSchedulerLayout :page-title="pageTitle">
    <slot />
  </PortSchedulerLayout>
</template>

<script setup>
  import PortSchedulerLayout from './PortSchedulerLayout.vue'

  defineProps({
    pageTitle: {
      type: String,
      default: '',
    },
  })
</script>
