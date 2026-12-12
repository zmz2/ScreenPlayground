<template>
  <div class="qa-split">
    <aside class="qa-split-left">
      <slot name="list" />
    </aside>
    <section class="qa-split-right">
      <slot />
    </section>
  </div>
</template>

<script setup>
</script>

<style scoped>
.qa-split {
  display: grid;
  grid-template-columns: 360px minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

.qa-split-left {
  position: sticky;
  top: 96px;
  align-self: start;
  display: grid;
  gap: 12px;
}

.qa-split-right {
  display: grid;
  gap: 16px;
}

@media (max-width: 1100px) {
  .qa-split {
    grid-template-columns: 1fr;
  }
  .qa-split-left {
    position: relative;
    top: 0;
  }
}
</style>
