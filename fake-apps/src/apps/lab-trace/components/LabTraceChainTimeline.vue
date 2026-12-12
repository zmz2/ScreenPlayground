<template>
  <v-card class="timeline-card" data-testid="lab-trace-chain-timeline" elevation="0">
    <v-card-title class="d-flex align-center justify-space-between flex-wrap gap-2">
      <div>
        <div class="kicker">Sample Chain Node Flow</div>
        <div class="text-subtitle-1 font-weight-bold mt-1">Traceable chain from collection to destruction</div>
      </div>
      <div class="legend">
        <span class="lg done">Completed</span>
        <span class="lg current">Current</span>
        <span class="lg pending">Pending</span>
      </div>
    </v-card-title>

    <v-card-text>
      <div v-if="items.length === 0" class="empty">No nodes available yet.</div>

      <ol v-else class="timeline">
        <li v-for="(item, idx) in items" :key="item.id || idx" class="node" :class="item.status">
          <div class="rail">
            <div class="dot" :class="toneClass(item)" />
            <div v-if="idx < items.length - 1" class="line" />
          </div>

          <div class="content">
            <header class="row">
              <div class="label">
                <strong>{{ item.label }}</strong>
                <span class="actor">· {{ item.actor }}</span>
              </div>
              <div class="meta">
                <span v-if="item.time" class="time">{{ item.time }}</span>
                <span class="state">{{ statusLabel(item.status) }}</span>
              </div>
            </header>
            <p class="note">{{ item.note }}</p>
            <p v-if="item.signerText" class="signer">Dual Sign: {{ item.signerText }}</p>
          </div>
        </li>
      </ol>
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

  function statusLabel (status = '') {
    if (status === 'done') return 'Completed'
    if (status === 'current') return 'Current Node'
    return 'Pending'
  }

  function toneClass (item) {
    const tone = String(item?.tone || '')
    if (tone === 'danger') return 'danger'
    if (tone === 'warning') return 'warning'
    return 'safe'
  }
</script>

<style scoped>
.timeline-card {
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

.legend {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
}

.lg {
  border: 1px solid var(--lt-border);
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 0.76rem;
  background: rgba(255, 255, 255, 0.82);
  color: color-mix(in srgb, var(--lt-muted) 86%, white);
}

.lg.done {
  color: var(--lt-safe);
  border-color: color-mix(in srgb, var(--lt-safe) 18%, transparent);
}

.lg.current {
  color: var(--lt-warning);
  border-color: color-mix(in srgb, var(--lt-warning) 20%, transparent);
}

.lg.pending {
  color: color-mix(in srgb, var(--lt-ink) 52%, white);
}

.empty {
  color: var(--lt-muted);
}

.timeline {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.node {
  display: grid;
  grid-template-columns: 20px minmax(0, 1fr);
  gap: 14px;
  align-items: flex-start;
}

.rail {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
}

.dot {
  width: 12px;
  height: 12px;
  border-radius: 999px;
  background: var(--lt-safe);
  box-shadow: 0 0 0 4px rgba(31, 122, 87, 0.12);
  margin-top: 5px;
}

.dot.warning {
  background: var(--lt-warning);
  box-shadow: 0 0 0 4px rgba(127, 94, 20, 0.12);
  animation: pulse-dot 1.5s ease-in-out infinite;
}

@keyframes pulse-dot {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.2); }
}

.dot.danger {
  background: var(--lt-danger);
  box-shadow: 0 0 0 4px rgba(185, 66, 66, 0.12);
}

.line {
  flex: 1 1 auto;
  width: 2px;
  background: color-mix(in srgb, var(--lt-border) 90%, transparent);
  margin-top: 10px;
  border-radius: 99px;
}

.content {
  border: 1px solid var(--lt-border);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.92);
  padding: 12px 12px 10px;
}

.row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.label {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.actor {
  color: var(--lt-muted);
  font-size: 0.86rem;
}

.meta {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--lt-muted);
  font-size: 0.84rem;
}

.state {
  border: 1px solid var(--lt-border);
  border-radius: 999px;
  padding: 2px 8px;
  background: rgba(255, 255, 255, 0.82);
}

.node.done .state {
  border-color: color-mix(in srgb, var(--lt-safe) 18%, transparent);
  color: var(--lt-safe);
}

.node.current .state {
  border-color: color-mix(in srgb, var(--lt-warning) 20%, transparent);
  color: var(--lt-warning);
  background: rgba(127, 94, 20, 0.1);
}

.node.current .content {
  border-color: var(--lt-warning);
  box-shadow: 0 4px 12px rgba(127, 94, 20, 0.15);
}

.note {
  margin: 8px 0 0;
  color: color-mix(in srgb, var(--lt-ink) 80%, white);
  line-height: 1.5;
}

.signer {
  margin: 8px 0 0;
  color: color-mix(in srgb, var(--lt-ink) 70%, white);
  font-size: 0.86rem;
}
</style>
