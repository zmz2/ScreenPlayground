<template>
  <div
    class="block"
    :class="{ selected, conflictHigh, conflictMedium, dragging: drag.active }"
    role="button"
    :style="blockStyle"
    tabindex="0"
    @click.stop="emit('select')"
    @keydown.enter.prevent="emit('select')"
    @pointerdown="onDown"
  >
    <div class="block-top">
      <span class="tag">{{ tag }}</span>
      <span v-if="priority" class="prio">{{ priority }}</span>
    </div>
    <div class="block-main">
      <strong class="name">{{ title }}</strong>
      <span class="meta">{{ timeText }}</span>
    </div>
    <div class="block-foot">
      <span class="chips">{{ chipText }}</span>
      <span aria-hidden="true" class="handle">⋮⋮</span>
    </div>
  </div>
</template>

<script setup>
  import { computed, onBeforeUnmount, reactive } from 'vue'

  const props = defineProps({
    leftPx: { type: Number, default: 0 },
    widthPx: { type: Number, default: 120 },
    title: { type: String, default: '' },
    tag: { type: String, default: '' },
    priority: { type: String, default: '' },
    timeText: { type: String, default: '' },
    chipText: { type: String, default: '' },
    selected: { type: Boolean, default: false },
    conflictHigh: { type: Boolean, default: false },
    conflictMedium: { type: Boolean, default: false },
  })

  const emit = defineEmits(['drag', 'dragEnd', 'select'])

  const drag = reactive({
    active: false,
    pointerId: null,
    startX: 0,
    baseLeft: 0,
  })

  const blockStyle = computed(() => ({
    left: `${props.leftPx}px`,
    width: `${Math.max(72, props.widthPx)}px`,
  }))

  function onMove (ev) {
    if (!drag.active || ev.pointerId !== drag.pointerId) return
    const dx = ev.clientX - drag.startX
    emit('drag', { deltaX: dx })
  }

  function onUp (ev) {
    if (!drag.active || ev.pointerId !== drag.pointerId) return
    drag.active = false
    emit('dragEnd')
    try {
      ev.currentTarget?.releasePointerCapture?.(drag.pointerId)
    } catch {
    // ignore
    }
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
  }

  function onDown (ev) {
    drag.active = true
    drag.pointerId = ev.pointerId
    drag.startX = ev.clientX
    drag.baseLeft = props.leftPx
    try {
      ev.currentTarget?.setPointerCapture?.(drag.pointerId)
    } catch {
    // ignore
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  onBeforeUnmount(() => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
  })
</script>

<style scoped>
.block {
  position: absolute;
  top: 10px;
  height: 72px;
  border-radius: 14px;
  border: 1.5px solid rgba(255, 255, 255, 0.18);
  background:
    linear-gradient(180deg, rgba(31, 119, 210, 0.24), rgba(255, 255, 255, 0.06));
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.18);
  padding: 10px 12px 10px;
  cursor: grab;
  user-select: none;
  color: rgba(255, 255, 255, 0.92);
  overflow: hidden;
  transition: border-color 150ms ease, box-shadow 150ms ease, transform 80ms ease;
  /* Elder: Larger touch target */
  min-width: 80px;
}

.block:hover {
  border-color: rgba(246, 195, 67, 0.28);
  transform: translateY(-1px);
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.25);
}

/* Enhanced selected state - more prominent highlight */
.block.selected {
  border-color: rgba(246, 195, 67, 0.85);
  box-shadow:
    0 0 0 4px rgba(246, 195, 67, 0.3),
    0 12px 48px rgba(0, 0, 0, 0.35),
    inset 0 0 28px rgba(246, 195, 67, 0.12);
  transform: translateY(-2px) scale(1.01);
  z-index: 10;
  animation: selectedPulse 2s ease-in-out infinite;
}

/* Selected state top highlight bar */
.block.selected::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, rgba(246, 195, 67, 0.5), rgba(246, 195, 67, 1), rgba(246, 195, 67, 0.5));
  border-radius: 12px 12px 0 0;
  animation: topBarShine 2s ease-in-out infinite;
}

@keyframes selectedPulse {
  0%, 100% {
    box-shadow:
      0 0 0 4px rgba(246, 195, 67, 0.3),
      0 12px 48px rgba(0, 0, 0, 0.35),
      inset 0 0 28px rgba(246, 195, 67, 0.12);
  }
  50% {
    box-shadow:
      0 0 0 6px rgba(246, 195, 67, 0.2),
      0 12px 48px rgba(0, 0, 0, 0.35),
      inset 0 0 35px rgba(246, 195, 67, 0.18);
  }
}

@keyframes topBarShine {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}

.block.dragging {
  cursor: grabbing;
  filter: saturate(1.1);
  transform: translateY(-1px);
}

.block.conflictHigh {
  background:
    linear-gradient(180deg, rgba(239, 83, 80, 0.28), rgba(255, 255, 255, 0.06));
  border-color: rgba(239, 83, 80, 0.5);
}

.block.conflictMedium {
  background:
    linear-gradient(180deg, rgba(246, 195, 67, 0.22), rgba(255, 255, 255, 0.06));
  border-color: rgba(246, 195, 67, 0.45);
}

.block-top,
.block-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.72);
}

.tag {
  letter-spacing: 0.08em;
  text-transform: uppercase;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
}

.prio {
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.25);
  border: 1px solid rgba(255, 255, 255, 0.14);
  font-size: 12px;
}

.block-main {
  margin-top: 4px;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}

.name {
  font-size: 15px;
  letter-spacing: 0.01em;
  font-weight: 800;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.meta {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.7);
  white-space: nowrap;
}

.chips {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 80%;
  font-size: 12px;
}

.handle {
  opacity: 0.8;
  letter-spacing: -2px;
  font-size: 14px;
}
</style>
