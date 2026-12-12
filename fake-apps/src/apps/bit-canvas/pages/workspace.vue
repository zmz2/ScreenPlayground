<template>
  <section class="bit-page" data-testid="bit-workspace-page">
    <!-- Toast Notification -->
    <div v-if="toastText" class="bit-toast" :class="`toast-${toastType}`">
      <span>{{ toastText }}</span>
    </div>

    <!-- Delete Frame Confirmation Modal -->
    <div v-if="showDeleteModal" class="bit-modal-mask" @click.self="cancelDeleteFrame">
      <div class="bit-modal">
        <h3>Confirm Delete Frame</h3>
        <p>Are you sure you want to delete the current frame? This action cannot be undone.</p>
        <div class="bit-modal-actions">
          <button class="bit-btn warn" type="button" @click="executeDeleteFrame">Confirm Delete</button>
          <button class="bit-btn" type="button" @click="cancelDeleteFrame">Cancel</button>
        </div>
      </div>
    </div>
    <BitCanvasStageNav
      current="workspace"
      subtitle="Refine lines, fill colors, and align frames."
      title="Start Refining"
    >
      <template #actions>
        <RouterLink class="bit-btn primary" data-testid="bit-go-output-btn" to="/apps/bit-canvas/output">Go to Export</RouterLink>
      </template>
    </BitCanvasStageNav>

    <main class="bit-page-layout">
      <section class="bit-grid">
        <aside class="bit-panel tool-panel">
          <div class="bit-header-row">
            <h2>Tools & Colors</h2>
          </div>
          <div class="tool-list" data-testid="bit-toolbox">
            <button
              v-for="tool in tools"
              :key="tool.id"
              class="tool-btn"
              :class="{ active: store.activeTool === tool.id }"
              :data-testid="`bit-tool-${tool.id}`"
              type="button"
              @click="store.setTool(tool.id)"
            >
              <span class="glyph">{{ tool.glyph }}</span>
              <span>{{ tool.label }}</span>
            </button>
          </div>

          <div class="tool-fields">
            <label>
              Resolution
              <select data-testid="bit-resolution-select" :value="store.canvas.width" @change="onResolutionChange">
                <option v-for="size in resolutionOptions" :key="size" :value="size">{{ size }} x {{ size }}</option>
              </select>
            </label>
            <label>
              Zoom {{ store.canvas.zoom.toFixed(1) }}x
              <input
                data-testid="bit-zoom-range"
                max="4"
                min="1"
                step="0.5"
                type="range"
                :value="store.canvas.zoom"
                @input="onZoomChange"
              >
            </label>
            <button class="bit-btn" data-testid="bit-add-layer" type="button" @click="guardedAddLayer">Add Layer</button>
            <button class="bit-btn" data-testid="bit-toggle-onion" type="button" @click="store.toggleOnionSkin">
              Onion {{ store.onionSkin ? 'ON' : 'OFF' }}
            </button>
            <button class="bit-btn" data-testid="bit-save-snapshot" type="button" @click="saveSnapshot">Save Current Progress</button>
          </div>

          <div class="palette-shell">
            <div class="bit-header-row compact">
              <h3>Palette</h3>
              <span data-testid="bit-palette-count">{{ store.palette.length }} colors</span>
            </div>
            <div class="palette-grid">
              <button
                v-for="(color, index) in store.palette"
                :key="`${color}-${index}`"
                class="swatch"
                :class="{ active: store.activeColor === color }"
                :data-testid="`bit-palette-${index}`"
                :style="{ background: color }"
                type="button"
                @click="store.selectColor(color)"
              >
                <span class="sr-only">{{ color }}</span>
              </button>
            </div>
            <div class="palette-actions">
              <input
                v-model="customColor"
                data-testid="bit-custom-color-input"
                placeholder="#FF9F1C"
                type="text"
                @keydown.enter.prevent="addCustomColor"
              >
              <button class="bit-btn" data-testid="bit-add-custom-color" type="button" @click="addCustomColor">Add</button>
            </div>
          </div>
        </aside>

        <article class="bit-panel canvas-panel">
          <div class="bit-header-row">
            <div>
              <h2>{{ store.fileName }}.png</h2>
              <p>{{ activeToolGuide }}</p>
            </div>
            <div class="bit-pill-row">
              <span class="bit-pill" data-testid="bit-active-tool">Tool: {{ store.activeTool }}</span>
              <span class="bit-pill" data-testid="bit-active-color">Color: {{ store.activeColor }}</span>
              <span class="bit-pill" data-testid="bit-painted-count">Pixels: {{ store.paintedPixelCount }}</span>
              <span class="bit-pill">Frame Diff: {{ activeFrameDiff }}</span>
            </div>
          </div>

          <div class="canvas-wrap">
            <div class="pixel-grid" data-testid="bit-pixel-grid" :style="gridStyle" @pointerleave="endPointerPaint">
              <button
                v-for="cell in cells"
                :key="cell.key"
                class="pixel-cell"
                :data-testid="`bit-cell-${cell.x}-${cell.y}`"
                :style="cellStyleOf(cell.x, cell.y)"
                type="button"
                @pointerdown.prevent="beginPointerPaint(cell.x, cell.y)"
                @pointerenter.prevent="paintOnHover(cell.x, cell.y)"
              />
            </div>
          </div>
        </article>

        <aside class="bit-panel stack-panel">
          <div class="bit-header-row">
            <h2>Layer Stack</h2>
          </div>
          <div class="bit-list">
            <article
              v-for="layer in store.layers"
              :key="layer.id"
              class="bit-card layer-row"
              :class="{ active: layer.id === store.activeLayerId }"
              :data-testid="`bit-layer-row-${layer.id}`"
            >
              <button class="layer-main" type="button" @click="store.setActiveLayer(layer.id)">
                <strong>{{ layer.name }}</strong>
                <small>{{ layer.locked ? 'Locked' : 'Editable' }} · {{ layer.visible ? 'Visible' : 'Hidden' }}</small>
              </button>
              <div class="layer-actions">
                <button class="bit-btn" :data-testid="`bit-layer-visible-${layer.id}`" type="button" @click="store.toggleLayerVisibility(layer.id)">
                  {{ layer.visible ? 'Show' : 'Hide' }}
                </button>
                <button class="bit-btn" :data-testid="`bit-layer-lock-${layer.id}`" type="button" @click="store.toggleLayerLock(layer.id)">
                  {{ layer.locked ? 'Unlock' : 'Lock' }}
                </button>
                <select
                  :data-testid="`bit-layer-blend-${layer.id}`"
                  :value="layer.blendMode"
                  @change="event => onBlendChange(layer.id, event)"
                >
                  <option v-for="mode in blendModes" :key="`${layer.id}-${mode}`" :value="mode">{{ mode }}</option>
                </select>
              </div>
            </article>
          </div>
        </aside>
      </section>

      <section class="bit-panel timeline-panel">
        <div class="bit-header-row">
          <div>
            <h2>Timeline</h2>
            <p data-testid="bit-frame-count">{{ store.frameCount }} frames total</p>
          </div>
          <div class="frame-actions">
            <button class="bit-btn" data-testid="bit-add-frame" type="button" @click="guardedAddFrame">Add Frame</button>
            <button class="bit-btn" data-testid="bit-duplicate-frame" type="button" @click="guardedDuplicateFrame">Duplicate Frame</button>
            <button
              class="bit-btn warn"
              data-testid="bit-delete-frame"
              :disabled="deletingFrame"
              type="button"
              @click="confirmDeleteFrame"
            >{{ deletingFrame ? 'Deleting...' : 'Delete Frame' }}</button>
            <RouterLink class="bit-btn" to="/apps/bit-canvas/history">View Progress</RouterLink>
          </div>
        </div>

        <div class="frame-strip">
          <button
            v-for="frame in framePreviewList"
            :key="frame.id"
            class="frame-card"
            :class="{ active: frame.index === store.activeFrameIndex }"
            :data-testid="`bit-frame-${frame.index}`"
            type="button"
            @click="store.setActiveFrame(frame.index)"
          >
            <div class="thumb">
              <img v-if="frame.thumb" :alt="frame.name" :src="frame.thumb">
              <div v-else class="bit-empty">Empty Frame</div>
            </div>
            <strong>{{ frame.name }}</strong>
            <small>{{ frame.duration }}ms · Diff {{ frame.diff }} px</small>
          </button>
        </div>
        <p class="bit-note" data-testid="bit-status-text">{{ store.statusText }}</p>
      </section>
    </main>
  </section>
</template>

<script setup>
  import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
  import BitCanvasStageNav from '@/apps/bit-canvas/components/BitCanvasStageNav.vue'
  import { cellStyle, frameDiff, renderFramePreview } from '@/apps/bit-canvas/components/rendering'
  import { ensureBitCanvasReady } from '@/apps/bit-canvas/components/stageRuntime'
  import { useBitCanvasStore } from '@/apps/bit-canvas/stores/bitCanvas'
  import '@/apps/bit-canvas/components/bit-canvas-pages.css'

  const store = useBitCanvasStore()
  const pointerPainting = ref(false)
  const customColor = ref('#FF9F1C')
  const toastText = ref('')
  const toastType = ref('success')
  const showDeleteModal = ref(false)
  const deletingFrame = ref(false)
  let toastTimer = null
  let layerTimer = null
  let frameTimer = null
  let deleteTimer = null
  let dupTimer = null

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  function guardedAddLayer () {
    if (layerTimer) return
    layerTimer = setTimeout(() => {
      layerTimer = null
    }, 500)
    store.addLayer()
  }

  function guardedAddFrame () {
    if (frameTimer) return
    frameTimer = setTimeout(() => {
      frameTimer = null
    }, 500)
    store.addFrame()
  }

  function guardedDeleteFrame () {
    if (deleteTimer) return
    deleteTimer = setTimeout(() => {
      deleteTimer = null
    }, 500)
    const ok = store.deleteFrame()
    if (!ok) {
      showToast('At least 1 frame must remain. Cannot delete.', 'error')
    }
  }

  function guardedDuplicateFrame () {
    if (dupTimer) return
    dupTimer = setTimeout(() => {
      dupTimer = null
    }, 500)
    store.duplicateFrame()
  }

  function confirmDeleteFrame () {
    if (deleteTimer) return
    deleteTimer = setTimeout(() => {
      deleteTimer = null
    }, 500)
    showDeleteModal.value = true
  }

  function executeDeleteFrame () {
    showDeleteModal.value = false
    deletingFrame.value = true
    const frameName = store.frames[store.activeFrameIndex]?.name || 'Frame'
    const ok = store.deleteFrame()
    if (ok) {
      // hothead: Show success feedback after frame deletion
      showToast(`Deleted ${frameName}`, 'success')
    } else {
      showToast('At least 1 frame must remain. Cannot delete.', 'error')
    }
    setTimeout(() => {
      deletingFrame.value = false
    }, 300)
  }

  function cancelDeleteFrame () {
    showDeleteModal.value = false
  }

  const tools = [
    { id: 'pencil', glyph: '✏', label: 'Pencil (B)' },
    { id: 'eraser', glyph: '🧹', label: 'Eraser (E)' },
    { id: 'fill', glyph: '🪣', label: 'Fill (G)' },
    { id: 'picker', glyph: '💉', label: 'Picker (I)' },
    { id: 'select', glyph: '⬚', label: 'Select (S)' },
    { id: 'rectangle', glyph: '▭', label: 'Rect (R)' },
    { id: 'circle', glyph: '◯', label: 'Circle (C)' },
    { id: 'line', glyph: '╱', label: 'Line (L)' },
    { id: 'move', glyph: '✥', label: 'Move (V)' },
    { id: 'colorReplace', glyph: '⇄', label: 'Replace (X)' },
  ]

  const resolutionOptions = [16, 24, 32, 40, 48]
  const blendModes = ['normal', 'multiply', 'screen']

  const activeFrameDiff = computed(() => frameDiff(store, store.activeFrameIndex))

  const activeToolGuide = computed(() => {
    const map = {
      pencil: 'Point-by-point line refinement. Good for outlining and adding highlights.',
      eraser: 'Remove noise and trails for more stable frame differences.',
      fill: 'Fill entire layer. Build volume first, then refine.',
      picker: 'Pick color from canvas to avoid cross-frame color drift.',
      select: 'Mark anchor points for easy frame difference comparison.',
    }
    return map[store.activeTool] || 'Edit the current layer on the canvas.'
  })

  const cells = computed(() => {
    const list = []
    for (let y = 0; y < store.canvas.height; y += 1) {
      for (let x = 0; x < store.canvas.width; x += 1) {
        list.push({ key: `${x}-${y}`, x, y })
      }
    }
    return list
  })

  const gridStyle = computed(() => {
    const size = Math.round(11 * Number(store.canvas.zoom || 1))
    return {
      '--cell-size': `${size}px`,
      'gridTemplateColumns': `repeat(${store.canvas.width}, var(--cell-size))`,
    }
  })

  const framePreviewList = computed(() => {
    return store.frames.map((frame, index) => ({
      id: frame.id,
      index,
      name: frame.name,
      duration: frame.duration,
      diff: frameDiff(store, index),
      thumb: renderFramePreview(store, index, 5),
    }))
  })

  function cellStyleOf (x, y) {
    return cellStyle(store, x, y)
  }

  function onResolutionChange (event) {
    store.setResolution(Number(event?.target?.value || 24))
  }

  function onZoomChange (event) {
    store.setZoom(Number(event?.target?.value || 2))
  }

  function onBlendChange (layerId, event) {
    store.setLayerBlendMode(layerId, event?.target?.value || 'normal')
  }

  function beginPointerPaint (x, y) {
    pointerPainting.value = true
    store.beginStroke()
    store.applyToolOnCell(x, y)
  }

  function paintOnHover (x, y) {
    if (!pointerPainting.value) return
    if (['fill', 'picker', 'select'].includes(store.activeTool)) return
    store.applyToolOnCell(x, y)
  }

  function endPointerPaint () {
    if (pointerPainting.value) store.endStroke()
    pointerPainting.value = false
  }

  function addCustomColor () {
    const ok = store.addCustomColor(customColor.value)
    if (ok) customColor.value = store.customColor
  }

  function saveSnapshot () {
    store.saveSnapshot(`Workspace Progress ${store.snapshotCount + 1}`)
    showToast('Progress saved', 'success')
  }

  watch(
    () => store.customColor,
    value => {
      customColor.value = value
    },
  )

  onMounted(async () => {
    await ensureBitCanvasReady(store)
    customColor.value = store.customColor
    window.addEventListener('pointerup', endPointerPaint)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('pointerup', endPointerPaint)
  })
</script>

<style scoped>
.tool-panel {
  grid-column: span 3;
}

.canvas-panel {
  grid-column: span 6;
}

.stack-panel {
  grid-column: span 3;
}

.timeline-panel {
  grid-column: span 12;
}

.tool-list {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
}

.tool-btn {
  border: 1px solid #2b3a49;
  border-radius: 8px;
  background: #101824;
  color: #90a4ba;
  min-height: 58px;
  display: grid;
  place-items: center;
  gap: 3px;
  font: inherit;
  cursor: pointer;
}

.tool-btn .glyph {
  color: #eaf2ff;
  font-size: 17px;
}

.tool-btn.active {
  border-color: #55d7ff;
  background: #132130;
  color: #eaf2ff;
}

.tool-fields {
  margin-top: 12px;
  display: grid;
  gap: 8px;
}

.tool-fields label {
  display: grid;
  gap: 5px;
  color: #8ea2b9;
  font-size: 13px;
}

.tool-fields select,
.tool-fields input,
.layer-actions select,
.palette-actions input {
  height: 35px;
  border: 1px solid #314353;
  border-radius: 8px;
  background: #0d141d;
  color: #dbe8f7;
  padding: 0 9px;
  font: inherit;
}

.palette-shell {
  margin-top: 12px;
}

.bit-header-row.compact {
  margin-bottom: 8px;
}

.palette-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(22px, 1fr));
  gap: 7px;
}

.swatch {
  border: 1px solid #1f2a36;
  border-radius: 4px;
  height: 22px;
  cursor: pointer;
}

.swatch.active {
  border-color: #fff;
  box-shadow: 0 0 0 1px #55d7ff;
}

.palette-actions {
  margin-top: 8px;
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 8px;
}

.canvas-wrap {
  border: 1px solid #22303e;
  border-radius: 8px;
  background: #0b1118;
  padding: 10px;
  min-height: 500px;
  overflow: auto;
}

.pixel-grid {
  display: grid;
  width: max-content;
  user-select: none;
  touch-action: none;
}

.pixel-cell {
  width: var(--cell-size);
  height: var(--cell-size);
  border: 1px solid #24303d;
  background: #0f141b;
  padding: 0;
  cursor: crosshair;
}

.layer-row.active {
  border-color: #55d7ff;
}

.layer-main {
  border: 0;
  background: transparent;
  color: inherit;
  text-align: left;
  display: grid;
  gap: 2px;
  font: inherit;
  cursor: pointer;
}

.layer-main small {
  color: #8ea2b9;
}

.layer-actions {
  margin-top: 8px;
  display: grid;
  grid-template-columns: 54px 54px 1fr;
  gap: 6px;
}

.frame-strip {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 8px;
}

.frame-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.frame-card {
  border: 1px solid #253444;
  border-radius: 8px;
  background: #0b1118;
  color: #dce7f5;
  padding: 8px;
  text-align: left;
  cursor: pointer;
}

.frame-card.active {
  border-color: #55d7ff;
}

.thumb {
  border: 1px solid #253444;
  border-radius: 6px;
  min-height: 88px;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: #0c1219;
}

.thumb img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  image-rendering: pixelated;
}

.frame-card strong,
.frame-card small {
  display: block;
  margin-top: 6px;
}

.frame-card small {
  color: #8ea2b9;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  border: 0;
}

@media (max-width: 1280px) {
  .tool-panel,
  .canvas-panel,
  .stack-panel {
    grid-column: span 12;
  }

  .canvas-wrap {
    min-height: 360px;
  }
}

@media (max-width: 760px) {
  .tool-list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .layer-actions,
  .palette-actions {
    grid-template-columns: 1fr;
  }
}

/* ===== Toast Notification ===== */
.bit-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  animation: bit-toast-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
  text-align: center;
  max-width: 90vw;
}

.bit-toast.toast-success {
  background: linear-gradient(145deg, #5b63d4 0%, #4745b0 100%);
  color: #fff;
  border: 1px solid rgba(91, 99, 212, 0.4);
}

.bit-toast.toast-error {
  background: linear-gradient(145deg, #dc3545 0%, #a71d2a 100%);
  color: #fff;
  border: 1px solid rgba(220, 53, 69, 0.4);
}

@keyframes bit-toast-in {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

/* ===== Delete Confirmation Modal ===== */
.bit-modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(20, 30, 40, 0.7);
  display: grid;
  place-items: center;
  z-index: 200;
  padding: 16px;
}

.bit-modal {
  background: #1a2535;
  border: 1px solid #2b3a49;
  border-radius: 12px;
  padding: 20px;
  display: grid;
  gap: 12px;
  max-width: 360px;
  width: 100%;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.4);
}

.bit-modal h3 {
  margin: 0;
  color: #dce7f5;
}

.bit-modal p {
  margin: 0;
  color: #90a4ba;
  font-size: 14px;
  line-height: 1.5;
}

.bit-modal-actions {
  display: flex;
  gap: 8px;
  margin-top: 4px;
}
</style>
