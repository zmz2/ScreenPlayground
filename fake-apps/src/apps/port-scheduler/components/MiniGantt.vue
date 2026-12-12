<template>
  <div class="mini">
    <div class="axis mono">
      <span v-for="t in ticks" :key="t.ms" class="tick" :style="{ left: `${t.x}px` }">{{ t.label }}</span>
    </div>
    <div class="track" :style="{ width: `${width}px` }">
      <div class="grid" />
      <div
        v-for="item in bars"
        :key="item.id"
        class="bar"
        :class="{ moved: item.moved }"
        :style="{ left: `${item.left}px`, width: `${item.w}px` }"
        :title="item.title"
      />
    </div>
  </div>
</template>

<script setup>
  import { computed } from 'vue'
  import { formatHm } from '@/apps/port-scheduler/services/scheduler'

  const props = defineProps({
    horizon: { type: Object, required: true },
    assignments: { type: Array, default: () => [] },
    callsById: { type: Object, default: null },
    width: { type: Number, default: 320 },
    highlightIds: { type: Array, default: () => [] },
  })

  const pxPerMinute = computed(() => props.width / (24 * 60))

  const ticks = computed(() => {
    const list = []
    for (let hr = 0; hr <= 24; hr += 6) {
      const ms = props.horizon.startMs + hr * 60 * 60 * 1000
      list.push({ ms, x: Math.round(hr * 60 * pxPerMinute.value), label: formatHm(ms) })
    }
    return list
  })

  const bars = computed(() => {
    const h = props.horizon
    return (props.assignments || []).map(a => {
      const startMin = (a.startMs - h.startMs) / (60 * 1000)
      const endMin = (a.endMs - h.startMs) / (60 * 1000)
      const left = Math.round(startMin * pxPerMinute.value)
      const w = Math.max(6, Math.round((endMin - startMin) * pxPerMinute.value))
      const call = props.callsById?.get?.(a.callId) || null
      const title = `${call?.name || a.callId} ${formatHm(a.startMs)}-${formatHm(a.endMs)}`
      return { id: a.id, left, w, moved: props.highlightIds.includes(a.id), title }
    })
  })
</script>

<style scoped>
.mini {
  display: grid;
  gap: 6px;
}

.axis {
  position: relative;
  height: 18px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 11px;
}

.tick {
  position: absolute;
  top: 0;
  transform: translateX(-50%);
  white-space: nowrap;
}

.track {
  position: relative;
  height: 34px;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(0, 0, 0, 0.22);
}

.grid {
  position: absolute;
  inset: 0;
  background:
    repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.06) 0, rgba(255, 255, 255, 0.06) 1px, transparent 1px, transparent 32px);
  opacity: 0.7;
}

.bar {
  position: absolute;
  top: 7px;
  height: 18px;
  border-radius: 9px;
  background: rgba(31, 119, 210, 0.75);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.18);
}

.bar.moved {
  background: rgba(246, 195, 67, 0.85);
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
}
</style>
