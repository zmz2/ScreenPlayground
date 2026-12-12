<template>
  <section class="bit-page" data-testid="bit-output-page">
    <BitCanvasStageNav
      current="output"
      subtitle="Confirm size, usage, and recent exports."
      title="Export Check"
    >
      <template #actions>
        <RouterLink class="bit-btn" to="/apps/bit-canvas/workspace">Back to Editor</RouterLink>
      </template>
    </BitCanvasStageNav>

    <main class="bit-page-layout">
      <section class="bit-grid">
        <article class="bit-panel export-main">
          <div class="bit-header-row">
            <div>
              <h2>Export Settings</h2>
              <p>Confirm usage and scale before exporting to avoid generating wrong sizes.</p>
            </div>
          </div>

          <div class="export-guide">
            <details>
              <summary>Export Process Guide</summary>
              <ol>
                <li><strong>Select Usage</strong>: Choose Sprite Strip (for idle and walk loops), Battle Loop (for skill actions and hit feedback), or NPC Sheet (for story characters and portrait animations).</li>
                <li><strong>Confirm Scale</strong>: Different usage types have different export scales, affecting final output size.</li>
                <li><strong>Click Export</strong>: Click "Export SpriteSheet" button to generate preview.</li>
                <li><strong>Download</strong>: After preview is generated, click "Download Latest Export" to save PNG file.</li>
              </ol>
            </details>
          </div>

          <div class="settings-grid">
            <label>
              Export Usage
              <select data-testid="bit-export-preset-select" :value="store.exportPreset" @change="onExportPresetChange">
                <option v-for="preset in exportPresetOptions" :key="preset.id" :value="preset.id">{{ preset.label }}</option>
              </select>
            </label>
            <label>
              Preview FPS
              <select data-testid="bit-preview-fps-select" :value="store.previewFps" @change="onPreviewFpsChange">
                <option v-for="fps in fpsOptions" :key="fps" :value="fps">{{ fps }} FPS</option>
              </select>
            </label>
            <label>
              Filename
              <input data-testid="bit-file-input" type="text" :value="store.fileName" @change="onRenameFile">
            </label>
          </div>

          <div class="bit-pill-row">
            <span class="bit-pill">Estimated Output {{ predictedExportText }}</span>
            <span class="bit-pill">Export Count <strong data-testid="bit-export-count">{{ store.exportCount }}</strong></span>
            <span class="bit-pill">Last Output {{ lastExportText }}</span>
          </div>

          <div class="action-row">
            <button
              class="bit-btn primary"
              data-testid="bit-export-sprite"
              :disabled="exporting"
              type="button"
              @click="handleExportSprite"
            >
              {{ exporting ? 'Exporting...' : 'Export SpriteSheet' }}
            </button>
            <RouterLink class="bit-btn" to="/apps/bit-canvas/history">View Project History</RouterLink>
          </div>
        </article>

        <article class="bit-panel preview-panel" data-testid="bit-export-preview">
          <div class="bit-header-row">
            <div>
              <h2>Export Preview</h2>
              <p>{{ exportPresetMeta.note }}</p>
            </div>
          </div>

          <div class="preview-shell">
            <img v-if="spritePreviewImage" alt="sprite preview" data-testid="bit-export-image" :src="spritePreviewImage">
            <div v-else class="bit-empty">Not exported yet. Click the button above to generate spritesheet.</div>
          </div>

          <a
            v-if="store.lastExport.dataUrl"
            class="bit-btn primary"
            data-testid="bit-download-link"
            :download="`${store.fileName || 'sprite'}.png`"
            :href="store.lastExport.dataUrl"
          >
            Download Latest Export
          </a>
        </article>

        <aside class="bit-panel side-panel">
          <h2>Export Log</h2>
          <div class="bit-list">
            <article v-for="item in exportLogs" :key="item.id" class="bit-card">
              <strong>{{ item.title }}</strong>
              <span>{{ item.detail }}</span>
              <small>{{ item.when }}</small>
            </article>
            <div v-if="exportLogs.length === 0" class="bit-empty">No export records yet.</div>
          </div>

          <h3>Quick Jump</h3>
          <div class="action-row">
            <RouterLink class="bit-btn" to="/apps/bit-canvas/workspace">Edit in Canvas</RouterLink>
            <RouterLink class="bit-btn" to="/apps/bit-canvas/templates">Switch Preset</RouterLink>
          </div>
        </aside>
      </section>
    </main>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import BitCanvasStageNav from '@/apps/bit-canvas/components/BitCanvasStageNav.vue'
  import { renderSpritePreview } from '@/apps/bit-canvas/components/rendering'
  import { ensureBitCanvasReady, formatStamp } from '@/apps/bit-canvas/components/stageRuntime'
  import { useBitCanvasStore } from '@/apps/bit-canvas/stores/bitCanvas'
  import '@/apps/bit-canvas/components/bit-canvas-pages.css'

  const store = useBitCanvasStore()
  const exporting = ref(false)
  const fpsOptions = [6, 8, 10, 12, 14]
  const exportPresetOptions = [
    { id: 'sprite-strip', label: 'Sprite Strip', note: 'Suitable for idle and walk loops.', scale: 8 },
    { id: 'battle-loop', label: 'Battle Loop', note: 'Suitable for skill actions and hit feedback.', scale: 6 },
    { id: 'npc-sheet', label: 'NPC Sheet', note: 'Suitable for story characters and portrait animations.', scale: 10 },
  ]

  const exportPresetMeta = computed(() => {
    return exportPresetOptions.find(item => item.id === store.exportPreset) || exportPresetOptions[0]
  })

  const predictedExportText = computed(() => {
    const scale = exportPresetMeta.value.scale || 6
    return `${store.canvas.width * Math.max(store.frameCount, 1) * scale} x ${store.canvas.height * scale}`
  })

  const spritePreviewImage = computed(() => {
    return store.lastExport.dataUrl || renderSpritePreview(store, exportPresetMeta.value.scale || 6)
  })

  const lastExportText = computed(() => {
    if (!store.lastExport.width || !store.lastExport.height) return 'None'
    return `${store.lastExport.width} x ${store.lastExport.height}`
  })

  const exportLogs = computed(() => {
    return store.activityLog
      .filter(item => item.type === 'export')
      .slice(0, 8)
      .map(item => ({
        id: item.id,
        title: item.title,
        detail: item.detail,
        when: formatStamp(item.createdAt),
      }))
  })

  function onExportPresetChange (event) {
    store.setExportPreset(event?.target?.value || 'sprite-strip')
  }

  function onPreviewFpsChange (event) {
    store.setPreviewFps(Number(event?.target?.value || 8))
  }

  function onRenameFile (event) {
    store.renameFile(event?.target?.value || store.fileName)
  }

  async function handleExportSprite () {
    if (!store.frameCount || typeof document === 'undefined') return

    // hothead: Check if any frame has painted pixels
    const totalPixels = store.frames.reduce((sum, frame) => {
      let count = 0
      for (const layer of frame.layers || []) {
        for (const color of layer.grid || []) {
          if (color) count += 1
        }
      }
      return sum + count
    }, 0)

    if (totalPixels === 0) {
      store.setStatus('Please draw on the canvas before exporting. Blank frames cannot generate a valid spritesheet.')
      return
    }

    exporting.value = true
    try {
      const scale = exportPresetMeta.value.scale || 6
      const dataUrl = renderSpritePreview(store, scale)
      if (!dataUrl) {
        store.setStatus('Export failed: Unable to create preview image.')
        return
      }

      store.setExportResult({
        dataUrl,
        width: store.canvas.width * store.frameCount * scale,
        height: store.canvas.height * scale,
        frameCount: store.frameCount,
        scale,
        fileName: store.fileName,
      })
      store.saveSnapshot(`Export Record ${store.exportCount}`)
    } finally {
      exporting.value = false
    }
  }

  onMounted(async () => {
    await ensureBitCanvasReady(store)
  })
</script>

<style scoped>
.export-main {
  grid-column: span 5;
}

.export-guide {
  margin-top: 12px;
  padding: 12px;
  border: 1px solid #243340;
  border-radius: 10px;
  background: rgba(13, 20, 29, 0.6);
}

.export-guide summary {
  cursor: pointer;
  font-weight: 600;
  color: #90a4ba;
  user-select: none;
}

.export-guide ol {
  margin: 10px 0 0;
  padding-left: 20px;
  color: #7a8fa8;
  font-size: 13px;
}

.export-guide li {
  margin-bottom: 6px;
  line-height: 1.5;
}

.export-guide strong {
  color: #a8c0dc;
}

.preview-panel {
  grid-column: span 4;
}

.side-panel {
  grid-column: span 3;
}

.settings-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.settings-grid label {
  display: grid;
  gap: 6px;
  color: #90a4ba;
  font-size: 13px;
}

.settings-grid select,
.settings-grid input {
  height: 35px;
  border: 1px solid #334557;
  border-radius: 8px;
  background: #0d141d;
  color: #dbe8f7;
  padding: 0 9px;
  font: inherit;
}

.action-row {
  margin-top: 12px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.preview-shell {
  margin-top: 10px;
  border: 1px solid #243340;
  border-radius: 8px;
  background: #0c1118;
  min-height: 260px;
  overflow: hidden;
  display: grid;
  place-items: center;
}

.preview-shell img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  image-rendering: pixelated;
}

@media (max-width: 1200px) {
  .export-main,
  .preview-panel,
  .side-panel {
    grid-column: span 12;
  }

  .settings-grid {
    grid-template-columns: 1fr;
  }
}
</style>
