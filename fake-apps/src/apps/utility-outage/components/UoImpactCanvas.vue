<template>
  <v-card class="uo-map" rounded="xl">
    <v-card-title class="uo-title">
      Impact Zone Simulation
      <span class="sub">Click on canvas to add points, at least 3 points needed to close and save</span>
    </v-card-title>
    <v-card-text>
      <div class="canvas-wrap">
        <svg
          aria-label="Impact zone selection canvas"
          class="canvas"
          role="img"
          :viewBox="`0 0 ${width} ${height}`"
          @click="onCanvasClick"
        >
          <defs>
            <pattern id="grid" :height="grid" patternUnits="userSpaceOnUse" :width="grid">
              <path :d="`M ${grid} 0 L 0 0 0 ${grid}`" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="1" />
            </pattern>
            <linearGradient
              id="polyFill"
              x1="0"
              x2="1"
              y1="0"
              y2="1"
            >
              <stop offset="0" stop-color="rgba(30,227,255,0.22)" />
              <stop offset="1" stop-color="rgba(255,210,74,0.12)" />
            </linearGradient>
          </defs>

          <rect fill="rgba(8,12,22,0.76)" :height="height" rx="18" :width="width" />
          <rect fill="url(#grid)" :height="height" rx="18" :width="width" />

          <g v-if="existingPolygon?.length >= 3">
            <path
              :d="existingPath"
              fill="url(#polyFill)"
              stroke="rgba(30,227,255,0.65)"
              stroke-width="2"
            />
          </g>

          <g v-if="draftPoints?.length >= 1">
            <path
              :d="draftPath"
              fill="none"
              stroke="rgba(255,115,89,0.7)"
              stroke-dasharray="6 6"
              stroke-width="2"
            />
          </g>

          <g>
            <circle
              v-for="a in assets"
              :key="a.id"
              :class="['asset', a.priority]"
              :cx="a.x"
              :cy="a.y"
              :r="assetRadius(a)"
            />
          </g>

          <g v-if="draftPoints?.length">
            <circle
              v-for="(p, idx) in draftPoints"
              :key="`${idx}-${p.x}-${p.y}`"
              class="vertex"
              :cx="p.x"
              :cy="p.y"
              r="5"
            />
          </g>
        </svg>

        <div class="legend">
          <div class="lg-item">
            <span class="sw key" />
            Critical
          </div>
          <div class="lg-item">
            <span class="sw imp" />
            Important
          </div>
          <div class="lg-item">
            <span class="sw nor" />
            General
          </div>
        </div>
      </div>

      <div class="tool-row">
        <v-btn class="tool" size="small" variant="tonal" @click="$emit('undo')">
          <v-icon icon="mdi-undo" start />
          Undo Point
        </v-btn>
        <v-btn class="tool" size="small" variant="tonal" @click="$emit('clear')">
          <v-icon icon="mdi-close-circle-outline" start />
          Clear All
        </v-btn>
        <v-spacer />
        <v-btn
          class="tool"
          color="warning"
          :disabled="(draftPoints?.length || 0) < 3 || saving"
          :loading="saving"
          size="small"
          variant="flat"
          @click="handleFinalize"
        >
          <v-icon v-if="!saving" icon="mdi-content-save-outline" start />
          {{ saving ? 'Saving...' : 'Close & Save' }}
        </v-btn>
      </div>
    </v-card-text>
  </v-card>
</template>

<script setup>
  import { computed, ref } from 'vue'
  import { clamp, polylinePath } from '@/apps/utility-outage/services/geo'

  const props = defineProps({
    width: { type: Number, default: 560 },
    height: { type: Number, default: 320 },
    grid: { type: Number, default: 28 },
    assets: { type: Array, default: () => [] },
    draftPoints: { type: Array, default: () => [] },
    existingPolygon: { type: Array, default: () => [] },
  })

  const existingPath = computed(() => polylinePath(props.existingPolygon, { close: true }))
  const draftPath = computed(() => polylinePath(props.draftPoints, { close: false }))

  function assetRadius (asset) {
    const p = String(asset?.priority || '')
    if (p === 'Critical') return 6
    if (p === 'Important') return 5
    return 4
  }

  function onCanvasClick (evt) {
    const svg = evt.currentTarget
    if (!svg) {
      return
    }
    const rect = svg.getBoundingClientRect()
    const x = ((evt.clientX - rect.left) / rect.width) * props.width
    const y = ((evt.clientY - rect.top) / rect.height) * props.height
    const next = { x: clamp(Math.round(x), 0, props.width), y: clamp(Math.round(y), 0, props.height) }
    // Avoid accidental double-click duplicate points
    const last = props.draftPoints?.at(-1)
    if (last && Math.abs(last.x - next.x) + Math.abs(last.y - next.y) < 6) {
      return
    }
    emit('add-point', next)
  }

  const emit = defineEmits(['add-point', 'undo', 'clear', 'finalize'])

  // anxious: Add loading state for save button
  const saving = ref(false)

  function handleFinalize () {
    if (saving.value) return
    saving.value = true
    emit('finalize')
    setTimeout(() => {
      saving.value = false
    }, 500)
  }
</script>

<style scoped>
.uo-map {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background:
    radial-gradient(1200px 420px at 25% 0%, rgba(30, 227, 255, 0.08), transparent 55%),
    radial-gradient(900px 380px at 80% 0%, rgba(255, 210, 74, 0.06), transparent 55%),
    rgba(8, 12, 22, 0.66);
  backdrop-filter: blur(10px);
}

.uo-title {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  font-weight: 950;
  letter-spacing: -0.02em;
}

.sub {
  color: rgba(226, 232, 240, 0.72);
  font-weight: 650;
  font-size: 0.85rem;
}

.canvas-wrap {
  position: relative;
}

.canvas {
  width: 100%;
  height: auto;
  border-radius: 18px;
  overflow: hidden;
  cursor: crosshair;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.45);
}

.asset {
  fill: rgba(148, 163, 184, 0.86);
  stroke: rgba(0, 0, 0, 0.3);
  stroke-width: 1;
}

.asset.Critical {
  fill: rgba(255, 115, 89, 0.9);
}

.asset.Important {
  fill: rgba(255, 210, 74, 0.92);
}

.asset.General {
  fill: rgba(110, 231, 183, 0.82);
}

.vertex {
  fill: rgba(255, 115, 89, 0.95);
  stroke: rgba(0, 0, 0, 0.45);
  stroke-width: 1;
}

.legend {
  position: absolute;
  left: 12px;
  bottom: 12px;
  display: flex;
  gap: 12px;
  padding: 8px 10px;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(4, 7, 14, 0.65);
  font-size: 0.82rem;
  font-weight: 700;
  color: rgba(226, 232, 240, 0.84);
}

.lg-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.sw {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  display: inline-block;
}
.sw.key { background: rgba(255, 115, 89, 0.95); }
.sw.imp { background: rgba(255, 210, 74, 0.95); }
.sw.nor { background: rgba(110, 231, 183, 0.9); }

.tool-row {
  margin-top: 14px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.tool {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(10, 18, 33, 0.52);
  font-weight: 750;
}
</style>
