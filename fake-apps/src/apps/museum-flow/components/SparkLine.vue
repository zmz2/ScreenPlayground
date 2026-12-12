<template>
  <div class="mf-spark" :style="{ height: `${height}px` }">
    <svg class="svg" role="img" :viewBox="`0 0 ${w} ${h}`">
      <defs>
        <linearGradient
          :id="gradId"
          x1="0"
          x2="0"
          y1="0"
          y2="1"
        >
          <stop offset="0%" :stop-color="stroke" stop-opacity="0.22" />
          <stop offset="100%" :stop-color="stroke" stop-opacity="0.02" />
        </linearGradient>
      </defs>
      <path v-if="areaPath" :d="areaPath" :fill="`url(#${gradId})`" />
      <path
        v-if="linePath"
        :d="linePath"
        fill="none"
        :stroke="stroke"
        stroke-linecap="round"
        stroke-width="2.6"
      />
      <circle
        v-if="lastPt"
        :cx="lastPt.x"
        :cy="lastPt.y"
        :fill="stroke"
        r="3.1"
      />
    </svg>
  </div>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    points: { type: Array, default: () => [] },
    height: { type: Number, default: 72 },
    stroke: { type: String, default: 'var(--mf-blue)' },
  })

  const w = 220
  const h = 72
  const gradId = `mf-spark-${Math.random().toString(16).slice(2)}`

  const normalized = computed(() => {
    const raw = (props.points || []).map(Number).filter(v => Number.isFinite(v))
    if (raw.length < 2) {
      return []
    }
    const min = Math.min(...raw)
    const max = Math.max(...raw)
    const span = Math.max(1e-6, max - min)
    const padX = 6
    const padY = 8
    return raw.map((v, i) => {
      const x = padX + (i / (raw.length - 1)) * (w - padX * 2)
      const y = padY + (1 - (v - min) / span) * (h - padY * 2)
      return { x, y }
    })
  })

  const linePath = computed(() => {
    const pts = normalized.value
    if (pts.length < 2) return ''
    return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  })

  const areaPath = computed(() => {
    const pts = normalized.value
    if (pts.length < 2) return ''
    const baseY = h - 6
    const head = `M ${pts[0].x.toFixed(1)} ${baseY.toFixed(1)}`
    const body = pts.map(p => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
    const tail = `L ${pts.at(-1).x.toFixed(1)} ${baseY.toFixed(1)} Z`
    return `${head} ${body} ${tail}`
  })

  const lastPt = computed(() => normalized.value.at(-1) || null)
</script>

<style scoped>
.mf-spark {
  width: 100%;
  border-radius: 14px;
  border: 1px solid rgba(17, 24, 39, 0.08);
  background:
    radial-gradient(600px 120px at 12% 0%, rgba(30, 136, 229, 0.12), transparent 60%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(255, 255, 255, 0.82));
  overflow: hidden;
}

.svg {
  width: 100%;
  height: 100%;
  display: block;
}
</style>
