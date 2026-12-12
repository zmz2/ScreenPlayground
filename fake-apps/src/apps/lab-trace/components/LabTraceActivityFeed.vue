<template>
  <v-card class="activity-card" data-testid="lab-trace-activity-feed" elevation="0">
    <v-card-title class="d-flex align-center justify-space-between flex-wrap gap-2">
      <div>
        <div class="kicker">Operation Records</div>
        <div class="text-subtitle-1 font-weight-bold mt-1">Recent 30 Entries</div>
      </div>
      <div class="text-caption text-medium-emphasis">For demonstrating closed-loop traceability</div>
    </v-card-title>

    <v-card-text>
      <div v-if="items.length === 0" class="empty">No records yet.</div>
      <div v-else class="feed">
        <article v-for="entry in items" :key="entry.id" class="entry" :class="entry.tone">
          <div class="head">
            <strong class="title">{{ entry.title }}</strong>
            <span class="time">{{ entry.time }}</span>
          </div>
          <p class="detail">{{ entry.detail }}</p>
        </article>
      </div>
    </v-card-text>
  </v-card>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    items: {
      type: Array,
      default: () => [],
    },
  })

  const items = computed(() => (Array.isArray(props.items) ? props.items : []))
</script>

<style scoped>
.activity-card {
  border: 1px solid var(--lt-border);
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.82);
}

.kicker {
  color: var(--lt-safe);
  font-weight: 800;
  letter-spacing: 0.08em;
  font-size: 0.78rem;
  text-transform: uppercase;
}

.empty {
  color: var(--lt-muted);
}

.feed {
  display: grid;
  gap: 10px;
}

.entry {
  border: 1px solid var(--lt-border);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.92);
  padding: 12px 12px 10px;
}

.entry.safe {
  border-color: color-mix(in srgb, var(--lt-safe) 16%, var(--lt-border));
}

.entry.warning {
  border-color: color-mix(in srgb, var(--lt-warning) 18%, var(--lt-border));
}

.entry.danger {
  border-color: color-mix(in srgb, var(--lt-danger) 18%, var(--lt-border));
}

.head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.title {
  color: var(--lt-ink);
}

.time {
  color: var(--lt-muted);
  font-size: 0.82rem;
}

.detail {
  margin: 8px 0 0;
  color: color-mix(in srgb, var(--lt-ink) 80%, white);
  line-height: 1.5;
}
</style>
