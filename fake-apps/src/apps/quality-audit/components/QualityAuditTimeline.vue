<template>
  <v-timeline class="qa-timeline" density="compact" side="end">
    <v-timeline-item
      v-for="(item, idx) in items"
      :key="`${idx}-${item.time}-${item.title}`"
      dot-color="primary"
      size="small"
    >
      <div class="qa-tl-item">
        <div class="qa-tl-head">
          <strong class="qa-tl-title">{{ item.title }}</strong>
          <span class="qa-tl-time">{{ item.time }}</span>
        </div>
        <p v-if="item.note" class="qa-tl-note">{{ item.note }}</p>
      </div>
    </v-timeline-item>
  </v-timeline>
</template>

<script setup>
  defineProps({
    items: { type: Array, default: () => [] },
  })
</script>

<style scoped>
.qa-timeline {
  padding-inline-start: 0;
}

.qa-tl-item {
  padding-bottom: 4px;
}

.qa-tl-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}

.qa-tl-title {
  color: rgba(10, 31, 55, 0.9);
}

.qa-tl-time {
  color: rgba(10, 31, 55, 0.55);
  font-size: 0.8rem;
}

.qa-tl-note {
  margin: 6px 0 0;
  color: rgba(10, 31, 55, 0.68);
}
</style>
