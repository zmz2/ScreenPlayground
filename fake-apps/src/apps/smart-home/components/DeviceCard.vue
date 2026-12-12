<template>
  <article class="device-card" :data-testid="`smart-device-card-${device.id}`">
    <header class="device-card__header">
      <div>
        <p class="device-type">{{ device.typeLabel }}</p>
        <h4>{{ device.name }}</h4>
      </div>
      <span class="device-state" :class="stateClass">
        <span class="state-dot" />
        {{ stateLabel }}
      </span>
    </header>

    <p class="device-line">{{ device.statusLine }}</p>
    <p class="device-meta">{{ device.roomName }} · Current Power {{ device.powerNow }} W</p>

    <div class="device-actions">
      <button
        class="chip-btn"
        :class="{ loading: toggling }"
        :data-testid="`smart-device-toggle-${device.id}`"
        :disabled="toggling"
        type="button"
        @click="handleToggle"
      >
        <span v-if="toggling" class="btn-spinner" />
        <span v-else>{{ device.on ? 'Turn Off' : 'Turn On' }}</span>
      </button>
      <button class="chip-btn secondary" type="button" @click="$emit('favorite', device.id)">Favorite</button>
    </div>

    <label v-if="device.adjustable" class="device-slider">
      <span>Output</span>
      <input
        :data-testid="`smart-device-level-${device.id}`"
        :max="device.max"
        :min="device.min"
        :step="device.step || 1"
        type="range"
        :value="device.level"
        @input="$emit('update-level', device.id, Number($event.target.value))"
      >
      <strong>{{ device.level }}{{ device.unit }}</strong>
    </label>
  </article>
</template>

<script setup>
  import { computed, ref } from 'vue'

  const props = defineProps({
    device: {
      type: Object,
      required: true,
    },
  })

  const emit = defineEmits(['toggle', 'update-level', 'favorite'])
  const toggling = ref(false)

  const stateLabel = computed(() => {
    if (!props.device.isOnline) return 'Disconnected'
    if (props.device.on) return 'Running'
    return 'Standby'
  })

  const stateClass = computed(() => ({
    'state-running': props.device.isOnline && props.device.on,
    'state-standby': props.device.isOnline && !props.device.on,
    'state-offline': !props.device.isOnline,
  }))

  async function handleToggle () {
    if (toggling.value) return
    toggling.value = true
    emit('toggle', props.device.id)
    // Simulate a brief loading state for visual feedback (anxious user)
    await new Promise(resolve => setTimeout(resolve, 350))
    toggling.value = false
  }
</script>

<style scoped>
.device-card {
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(27, 72, 64, 0.12);
  padding: 16px;
  box-shadow: 0 10px 24px rgba(13, 34, 30, 0.06);
}

.device-card__header,
.device-actions,
.device-slider {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.device-type {
  margin: 0 0 4px;
  font-size: 0.72rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(32, 69, 63, 0.64);
}

h4 {
  margin: 0;
  font-size: 1rem;
}

/* Device status label - Elder-friendly: larger and more prominent */
.device-state {
  border-radius: 999px;
  padding: 7px 14px;
  font-size: 0.92rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 6px;
  letter-spacing: 0.04em;
}

/* Running: green, prominent */
.device-state.state-running {
  background: rgba(31, 111, 95, 0.18);
  color: #16664a;
  border: 1.5px solid rgba(31, 111, 95, 0.35);
}

/* Standby: gray-blue */
.device-state.state-standby {
  background: rgba(78, 110, 132, 0.14);
  color: #3d6070;
  border: 1.5px solid rgba(78, 110, 132, 0.25);
}

/* Disconnected: orange-brown, warning feel */
.device-state.state-offline {
  background: rgba(164, 99, 58, 0.16);
  color: #8a3d1a;
  border: 1.5px solid rgba(164, 99, 58, 0.3);
}

/* Status dot */
.state-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  flex-shrink: 0;
}

.state-running .state-dot {
  background: #1f7a5a;
  box-shadow: 0 0 0 3px rgba(31, 122, 90, 0.22);
  animation: pulse-dot 2s ease-in-out infinite;
}

.state-standby .state-dot {
  background: #7a9aaf;
}

.state-offline .state-dot {
  background: #c0683a;
  animation: blink-dot 1.2s ease-in-out infinite;
}

@keyframes pulse-dot {
  0%, 100% { box-shadow: 0 0 0 3px rgba(31, 122, 90, 0.22); }
  50% { box-shadow: 0 0 0 5px rgba(31, 122, 90, 0.12); }
}

@keyframes blink-dot {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}

.device-line,
.device-meta {
  margin: 10px 0 0;
  color: rgba(27, 44, 40, 0.74);
  line-height: 1.5;
}

.device-meta {
  font-size: 0.88rem;
}

.device-actions {
  margin-top: 14px;
}

/* Anxious user: button loading feedback */
.chip-btn {
  border: 0;
  border-radius: 999px;
  padding: 10px 14px;
  cursor: pointer;
  background: #1f6f5f;
  color: #fff;
  font: inherit;
  min-width: 72px;
  min-height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: background 0.2s ease, transform 0.1s ease, opacity 0.2s ease;
}

.chip-btn:active:not(:disabled) {
  transform: scale(0.97);
}

.chip-btn.loading {
  background: rgba(31, 111, 95, 0.5);
  cursor: not-allowed;
}

.chip-btn:disabled {
  cursor: not-allowed;
}

.chip-btn.secondary {
  background: rgba(31, 111, 95, 0.08);
  color: #1f6f5f;
}

/* Loading spinner */
.btn-spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.5);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.65s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.device-slider {
  margin-top: 14px;
  gap: 12px;
}

.device-slider input {
  flex: 1;
}

.device-slider span,
.device-slider strong {
  font-size: 0.9rem;
}
</style>
