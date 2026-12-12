<template>
  <section class="bit-shell" :class="`view-${activeView}`" data-testid="bit-shell">
    <header class="mission-bar panel-line">
      <div class="identity-block">
        <p class="kicker">Current Draft</p>
        <h1 data-testid="bit-title">{{ store.fileName }}.png</h1>
        <p class="subline">Canvas, timeline, layers, and export status are all concentrated on this page.</p>
      </div>

      <div class="mission-grid">
        <article v-for="item in missionCards" :key="item.label" class="mission-card">
          <span>{{ item.label }}</span>
          <strong>{{ item.value }}</strong>
          <small>{{ item.note }}</small>
        </article>
      </div>

      <div class="topbar-actions">
        <label class="mini-field">
          Filename
          <input
            data-testid="bit-file-input"
            maxlength="48"
            type="text"
            :value="store.fileName"
            @change="onRenameFile"
          >
        </label>

        <label class="mini-field">
          Resolution
          <select
            data-testid="bit-resolution-select"
            :value="store.canvas.width"
            @change="onResolutionChange"
          >
            <option v-for="size in resolutionOptions" :key="`res-${size}`" :value="size">{{ size }} x {{ size }}</option>
          </select>
        </label>

        <label class="mini-field">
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

        <label class="mini-field">
          Preview FPS
          <select data-testid="bit-preview-fps-select" :value="store.previewFps" @change="onPreviewFpsChange">
            <option v-for="fps in fpsOptions" :key="`fps-${fps}`" :value="fps">{{ fps }} FPS</option>
          </select>
        </label>

        <label class="mini-field">
          Export Usage
          <select data-testid="bit-export-preset-select" :value="store.exportPreset" @change="onExportPresetChange">
            <option v-for="preset in exportPresetOptions" :key="preset.id" :value="preset.id">{{ preset.label }}</option>
          </select>
        </label>

        <div class="action-pair">
          <button
            :class="['line-btn', store.onionSkin ? 'active' : '']"
            data-testid="bit-toggle-onion"
            type="button"
            @click="store.toggleOnionSkin"
          >
            Onion {{ store.onionSkin ? 'ON' : 'OFF' }}
          </button>

          <button class="line-btn" data-testid="bit-save-snapshot" type="button" @click="onSaveSnapshot">
            Save Current Draft
          </button>

          <button class="line-btn accent" data-testid="bit-export-sprite" type="button" @click="handleExportSprite">
            Export SpriteSheet
          </button>
        </div>
      </div>
    </header>

    <nav class="view-switch" data-testid="bit-view-nav">
      <button class="view-switch-btn" :class="{ active: activeView === 'overview' }" type="button" @click="navigateToView('overview')">
        Overview
      </button>
      <button class="view-switch-btn" :class="{ active: activeView === 'workspace' }" type="button" @click="navigateToView('workspace')">
        Drawing
      </button>
      <button class="view-switch-btn" :class="{ active: activeView === 'output' }" type="button" @click="navigateToView('output')">
        Export Check
      </button>
    </nav>

    <section class="stage-summary panel-line" data-testid="bit-stage-summary">
      <div class="stage-summary-body">
        <div class="stage-summary-main">
          <p class="stage-pill">{{ currentStage.label }}</p>
          <div class="stage-summary-copy">
            <h2>{{ currentStage.title }}</h2>
            <p class="stage-subtitle">{{ currentStage.subtitle }}</p>
            <p class="stage-focus">{{ primaryMissionFocus }}</p>
          </div>
        </div>
        <div class="stage-summary-actions">
          <p class="stage-note">{{ currentStage.note }}</p>
          <div class="stage-summary-cta">
            <button class="line-btn accent stage-cta" type="button" @click="handleStageAction">
              {{ currentStage.cta }}
            </button>
            <small>{{ currentStage.ctaHint }}</small>
          </div>
        </div>
      </div>
      <div class="stage-step-grid">
        <article v-for="stage in flowStages" :key="stage.id" class="stage-step" :class="{ active: stage.active }">
          <span>{{ stage.label }}</span>
          <p>{{ stage.note }}</p>
          <small>{{ stage.detail }}</small>
        </article>
      </div>
    </section>

    <section class="production-grid">
      <aside class="left-rail">
        <article class="continuity-card panel-line">
          <div class="panel-head">
            <h2>Continuity Log</h2>
            <span>{{ continuityHighlights[0]?.value }}</span>
          </div>
          <ul class="continuity-list">
            <li v-for="item in continuityHighlights" :key="item.label">
              <strong>{{ item.label }}</strong>
              <p>{{ item.value }}</p>
              <small>{{ item.detail }}</small>
            </li>
          </ul>
          <div class="continuity-actions">
            <button class="line-btn" type="button" @click="navigateToView('workspace')">Continue Drawing</button>
            <small>At any stage, you can refocus the frame timeline from here.</small>
          </div>
        </article>
        <article class="brief-card panel-line">
          <div class="panel-head">
            <h2>Production Brief</h2>
            <span>{{ exportPresetMeta.label }}</span>
          </div>
          <p class="brief-lead">{{ briefLead }}</p>
          <ul class="brief-list">
            <li v-for="item in briefBullets" :key="item">{{ item }}</li>
          </ul>
        </article>

        <article class="palette-card panel-line">
          <div class="panel-head">
            <h2>Palette</h2>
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
            <button class="line-btn" data-testid="bit-add-custom-color" type="button" @click="addCustomColor">
              Add Color
            </button>
          </div>
        </article>

        <article class="version-card panel-line">
          <div class="panel-head">
            <h2>Version List</h2>
            <span>{{ store.snapshotCount }} version nodes</span>
          </div>
          <div class="version-list" data-testid="bit-snapshot-list">
            <article v-for="(version, index) in store.snapshots" :key="version.id" class="version-row">
              <div>
                <strong>{{ version.label }}</strong>
                <p>{{ version.note }}</p>
                <small>{{ formatStamp(version.createdAt) }}</small>
              </div>
              <button
                class="line-btn tiny-restore"
                :data-testid="`bit-restore-snapshot-${index}`"
                type="button"
                @click="onRestoreSnapshot(version.id)"
              >
                Apply
              </button>
            </article>
            <div v-if="store.snapshots.length === 0" class="empty-box">No versions yet. Record a working node first.</div>
          </div>
        </article>
      </aside>

      <section class="stage-rail">
        <div class="preview-row">
          <article class="live-card panel-line">
            <div class="panel-head">
              <h2>Live Loop</h2>
              <div class="live-actions">
                <button class="line-btn" type="button" data-testid="bit-toggle-playback" @click="togglePlayback">
                  {{ playingPreview ? 'Pause Preview' : 'Play Preview' }}
                </button>
                <span class="status-pill">Current {{ displayPreviewIndex + 1 }} / {{ Math.max(store.frameCount, 1) }} frames</span>
              </div>
            </div>

            <div class="live-grid">
              <div class="preview-stage">
                <img v-if="livePreviewImage" alt="live frame preview" data-testid="bit-live-preview" :src="livePreviewImage">
                <div v-else class="empty-preview">Waiting for frame preview</div>
              </div>

              <div class="monitor-grid">
                <article v-for="item in monitorCards" :key="item.label" class="monitor-card">
                  <span>{{ item.label }}</span>
                  <strong>{{ item.value }}</strong>
                  <small>{{ item.note }}</small>
                </article>
              </div>
            </div>
          </article>

          <article class="export-card panel-line" data-testid="bit-export-preview">
            <div class="panel-head">
              <h2>Output Dock</h2>
              <span data-testid="bit-export-count">Exported {{ store.exportCount }} times</span>
            </div>

            <div class="export-preview-box">
              <img v-if="spritePreviewImage" alt="sprite sheet preview" data-testid="bit-export-image" :src="spritePreviewImage">
              <div v-else class="empty-preview">Export preview will appear here</div>
            </div>

            <p class="export-note">{{ exportPresetMeta.note }}</p>
            <p class="export-meta">Estimated output: {{ predictedExportText }}</p>

            <a
              v-if="store.lastExport.dataUrl"
              class="line-btn block-link"
              data-testid="bit-download-link"
              :download="`${store.fileName || 'sprite'}.png`"
              :href="store.lastExport.dataUrl"
            >
              Download Last Export
            </a>
          </article>
        </div>

        <article class="editor-stage panel-line">
          <div class="editor-head">
            <div class="editor-metrics">
              <span data-testid="bit-active-tool">Tool: {{ activeToolLabel }}</span>
              <span data-testid="bit-active-color">Color: {{ store.activeColor }}</span>
              <span data-testid="bit-painted-count">Pixels: {{ store.paintedPixelCount }}</span>
              <span data-testid="bit-frame-count">Frames: {{ store.frameCount }}</span>
              <span data-testid="bit-frame-diff-count">Frame Diff: {{ activeFrameDiff }} px</span>
            </div>
            <p class="status-inline">{{ activeToolGuide }}</p>
          </div>

          <div class="editor-body">
            <aside class="toolbox panel-line" data-testid="bit-toolbox">
              <button
                v-for="tool in tools"
                :key="tool.id"
                :class="['tool-btn', { active: store.activeTool === tool.id }]"
                :data-testid="`bit-tool-${tool.id}`"
                type="button"
                @click="store.setTool(tool.id)"
              >
                <span class="glyph">{{ tool.glyph }}</span>
                <span>{{ tool.label }}</span>
              </button>
            </aside>

            <article class="canvas-panel">
              <div class="canvas-head">
                <span>{{ store.activeFrame?.name || '--' }}</span>
                <span>{{ store.activeLayer?.name || '--' }}</span>
                <span>{{ store.activeLayerLocked ? 'Layer Locked' : 'Editable' }}</span>
              </div>

              <div class="canvas-wrap">
                <div
                  class="pixel-grid"
                  data-testid="bit-pixel-grid"
                  :style="gridStyle"
                  @pointerleave="endPointerPaint"
                >
                  <button
                    v-for="cell in cells"
                    :key="cell.key"
                    class="pixel-cell"
                    :data-testid="`bit-cell-${cell.x}-${cell.y}`"
                    :style="cellStyle(cell.x, cell.y)"
                    type="button"
                    @pointerdown.prevent="beginPointerPaint(cell.x, cell.y)"
                    @pointerenter.prevent="paintOnHover(cell.x, cell.y)"
                  />
                </div>
              </div>
            </article>

            <aside class="focus-card panel-line">
              <div class="panel-head compact">
                <h2>Tool Logic</h2>
                <span>{{ store.activeTool }}</span>
              </div>
              <p class="focus-copy">{{ activeToolFocus }}</p>
              <ul class="focus-list">
                <li>{{ store.onionSkin ? 'Onion skin is on. You can observe differences between adjacent frames.' : 'It is recommended to enable onion skin to help find animation breakpoints.' }}</li>
                <li>{{ store.activeLayerLocked ? 'Current layer is locked. Unlock it first before continuing to draw.' : 'Current layer can be edited directly.' }}</li>
                <li>Current export usage is "{{ exportPresetMeta.label }}". Output scale will change with usage.</li>
              </ul>
            </aside>
          </div>
        </article>

        <article class="timeline-card panel-line">
          <div class="panel-head">
            <h2>Timeline Filmstrip</h2>
            <div class="timeline-actions">
              <button class="line-btn" data-testid="bit-add-frame" type="button" @click="store.addFrame">+ Frame</button>
              <button class="line-btn" data-testid="bit-duplicate-frame" type="button" @click="store.duplicateFrame">Duplicate</button>
              <button class="line-btn" data-testid="bit-delete-frame" type="button" @click="store.deleteFrame">Delete</button>
            </div>
          </div>

          <div class="filmstrip-track">
            <button
              v-for="frame in framePreviewList"
              :key="frame.id"
              :class="['filmstrip-card', { active: frame.index === store.activeFrameIndex }]"
              :data-testid="`bit-frame-${frame.index}`"
              type="button"
              @click="store.setActiveFrame(frame.index)"
            >
              <div class="thumb-shell">
                <img v-if="frame.thumb" :alt="frame.name" :src="frame.thumb">
                <div v-else class="empty-preview">Empty frame</div>
              </div>
              <div class="filmstrip-meta">
                <strong>{{ frame.name }}</strong>
                <small>{{ frame.duration }}ms</small>
                <span>Diff {{ frame.diff }} px</span>
              </div>
            </button>
          </div>
        </article>
      </section>

      <aside class="right-rail">
        <article class="layers-card panel-line">
          <div class="panel-head">
            <h2>Layer Stack</h2>
            <button class="line-btn" data-testid="bit-add-layer" type="button" @click="store.addLayer">+ Layer</button>
          </div>

          <div class="layer-list">
            <article
              v-for="layer in store.layers"
              :key="layer.id"
              :class="['layer-row', { active: layer.id === store.activeLayerId }]"
              :data-testid="`bit-layer-row-${layer.id}`"
            >
              <button class="row-main" type="button" @click="store.setActiveLayer(layer.id)">
                <strong>{{ layer.name }}</strong>
                <small>{{ layer.locked ? 'Locked' : 'Editable' }} · {{ layer.visible ? 'Visible' : 'Hidden' }}</small>
              </button>

              <div class="layer-actions">
                <button
                  class="line-btn tiny"
                  :data-testid="`bit-layer-visible-${layer.id}`"
                  type="button"
                  @click="store.toggleLayerVisibility(layer.id)"
                >
                  {{ layer.visible ? 'Show' : 'Hide' }}
                </button>
                <button
                  class="line-btn tiny"
                  :data-testid="`bit-layer-lock-${layer.id}`"
                  type="button"
                  @click="store.toggleLayerLock(layer.id)"
                >
                  {{ layer.locked ? 'Unlock' : 'Lock' }}
                </button>
                <select
                  class="blend"
                  :data-testid="`bit-layer-blend-${layer.id}`"
                  :value="layer.blendMode"
                  @change="event => onBlendChange(layer.id, event)"
                >
                  <option v-for="mode in blendModes" :key="`${layer.id}-${mode}`" :value="mode">{{ mode }}</option>
                </select>
              </div>
            </article>
          </div>
        </article>

        <article class="feed-card panel-line">
          <div class="panel-head">
            <h2>Change Feed</h2>
            <span>{{ store.activityLog.length }} entries</span>
          </div>
          <p class="status-text" data-testid="bit-status-text">{{ store.statusText }}</p>
          <div class="feed-list" data-testid="bit-activity-list">
            <article v-for="item in store.activityPreview" :key="item.id" class="feed-row">
              <strong>{{ item.title }}</strong>
              <p>{{ item.detail }}</p>
              <small>{{ formatStamp(item.createdAt) }}</small>
            </article>
            <div v-if="store.activityPreview.length === 0" class="empty-box">No operation records yet.</div>
          </div>
        </article>
      </aside>
    </section>
  </section>
</template>

<script setup>
  import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
  import { useRouter } from 'vue-router'
  import { useBitCanvasStore } from '@/apps/bit-canvas/stores/bitCanvas'

  const store = useBitCanvasStore()
  const router = useRouter()
  const props = defineProps({
    initialView: {
      type: String,
      default: 'overview',
    },
  })
  const viewPaths = {
    overview: '/apps/bit-canvas',
    workspace: '/apps/bit-canvas/workspace',
    output: '/apps/bit-canvas/output',
  }
  const activeView = ref(props.initialView || 'overview')
  const pointerPainting = ref(false)
  const customColor = ref('#FF9F1C')
  const playingPreview = ref(true)
  const previewCursor = ref(0)
  let previewTimer = null

  // tool definitions with keyboard shortcuts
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

  const blendModes = ['normal', 'multiply', 'screen']
  const resolutionOptions = [16, 24, 32, 40, 48]
  const fpsOptions = [6, 8, 10, 12, 14]
  const exportPresetOptions = [
    { id: 'sprite-strip', label: 'Sprite Strip', note: 'Suitable for character idle, walk cycles and small loops, emphasizing frame-by-frame inspection.', scale: 8 },
    { id: 'battle-loop', label: 'Battle Loop', note: 'Suitable for skill wind-up and hit animations, with more compact output size.', scale: 6 },
    { id: 'npc-sheet', label: 'NPC Sprite Sheet', note: 'Suitable for plot characters and small actions next to shop portraits, with larger scale.', scale: 10 },
  ]

  const stageNarrative = {
    overview: {
      label: 'Project Overview',
      title: 'Project & Progress',
      subtitle: 'Recent projects, progress and export status are all summarized here.',
      focus: 'Current file, progress and export usage are centrally displayed.',
      note: 'Suitable for continuing editing from the last progress.',
      cta: 'Go to Drawing Page',
      ctaHint: 'Continue editing current canvas',
    },
    workspace: {
      label: 'Drawing Page',
      title: 'Frame-by-frame Editing',
      subtitle: 'Canvas, tools, layers and onion skin are synchronized in real time.',
      focus: 'Current changes will directly affect timeline, layers and preview.',
      note: 'Suitable for completing detailed drawing and saving progress.',
      cta: 'Open Output Check',
      ctaHint: 'View export results and recent progress',
    },
    output: {
      label: 'Output Check',
      title: 'Export Check',
      subtitle: 'Sprite preview, export records and progress records are all displayed here.',
      focus: 'Export results and records will help you do the final round of checks.',
      note: 'After confirming completion, you can return to the project page to continue the next round of editing.',
      cta: 'Back to Project Page',
      ctaHint: 'View project status and recent progress',
    },
  }

  const stageFlowTemplate = [
    {
      id: 'overview',
      label: 'Project Overview',
      note: 'View progress & export usage',
      detail: 'Suitable for continuing from the last progress.',
    },
    {
      id: 'workspace',
      label: 'Drawing Page',
      note: 'Frames, layers & tools',
      detail: 'All frame-by-frame changes sync to preview.',
    },
    {
      id: 'output',
      label: 'Output Review',
      note: 'Sprite & progress records',
      detail: 'Suitable for confirming export results and delivery status.',
    },
  ]

  const activeToolLabel = computed(() => tools.find(item => item.id === store.activeTool)?.label || store.activeTool)
  const exportPresetMeta = computed(() => {
    return exportPresetOptions.find(item => item.id === store.exportPreset) || exportPresetOptions[0]
  })

  const missionCards = computed(() => {
    return [
      {
        label: 'Current Goal',
        value: exportPresetMeta.value.label,
        note: exportPresetMeta.value.note,
      },
      {
        label: 'Frame Timeline',
        value: `${store.frameCount} frames`,
        note: `Current ${store.previewFps} FPS preview`,
      },
      {
        label: 'Canvas Size',
        value: `${store.canvas.width} x ${store.canvas.height}`,
        note: `${store.layerCount} layers / ${store.visibleLayerCount} visible`,
      },
    ]
  })

  const briefLead = computed(() => {
    return `${store.fileName}.png is currently working with ${exportPresetMeta.value.label} as the direction. The main screen only retains four core decisions: frame preview, canvas, layers and version nodes.`
  })

  const briefBullets = computed(() => {
    return [
      `Current active layer: ${store.activeLayer?.name || 'Not selected'}, ${store.activeLayerLocked ? 'locked' : 'can edit directly'}`,
      `Current frame diff: ${activeFrameDiff.value} px, used to quickly discover motion jumps and broken frames.`,
      `Export will be output at "${exportPresetMeta.value.label}" scale, estimated ${predictedExportText.value}.`,
    ]
  })

  const activeToolGuide = computed(() => {
    const map = {
      pencil: 'Draw point by point, suitable for trimming edges and adding keyframes.',
      eraser: 'Directly reduce pixels, suitable for removing trails and excess noise.',
      fill: 'Fill entire layer, suitable for first establishing large volume then refining details.',
      picker: 'Sample from the canvas, quickly return to original color scheme.',
      select: 'Mark current anchor points for manual frame diff comparison.',
    }
    return map[store.activeTool] || 'Edit current layer directly on canvas.'
  })

  const activeToolFocus = computed(() => {
    const map = {
      pencil: 'Currently more suitable for outline trimming and highlight touch-ups to make animation edges more stable.',
      eraser: 'Current focus is to remove incorrect outlines and excess trails to avoid dirty edges after export.',
      fill: 'Currently at the stage of uniform large-area color, suitable for first establishing volume relationships then refining locals.',
      picker: 'Currently need to return to existing color palette to avoid color drift between frames.',
      select: 'First mark anchor points, then check if there are jumps and misalignments in adjacent frames.',
    }
    return map[store.activeTool] || 'Current tool has no additional instructions.'
  })

  const cells = computed(() => {
    const rows = []
    for (let y = 0; y < store.canvas.height; y += 1) {
      for (let x = 0; x < store.canvas.width; x += 1) {
        rows.push({ key: `${x}-${y}`, x, y })
      }
    }
    return rows
  })

  const gridStyle = computed(() => {
    const size = Math.round(11 * Number(store.canvas.zoom || 1))
    return {
      '--cell-size': `${size}px`,
      'gridTemplateColumns': `repeat(${store.canvas.width}, var(--cell-size))`,
    }
  })

  const displayPreviewIndex = computed(() => {
    if (!store.frameCount) return 0
    return playingPreview.value ? previewCursor.value % store.frameCount : store.activeFrameIndex
  })

  const framePreviewList = computed(() => {
    return store.frames.map((frame, index) => ({
      id: frame.id,
      index,
      name: frame.name,
      duration: frame.duration,
      diff: frameDiff(index),
      thumb: renderFramePreview(index, 5),
    }))
  })

  const livePreviewImage = computed(() => framePreviewList.value[displayPreviewIndex.value]?.thumb || '')
  const spritePreviewImage = computed(() => store.lastExport.dataUrl || renderSpritePreview())
  const activeFrameDiff = computed(() => frameDiff(store.activeFrameIndex))
  const predictedExportText = computed(() => {
    const scale = exportPresetMeta.value.scale || 6
    return `${store.canvas.width * Math.max(store.frameCount, 1) * scale} x ${store.canvas.height * scale}`
  })

  const monitorCards = computed(() => {
    return [
      {
        label: 'Current Output',
        value: predictedExportText.value,
        note: exportPresetMeta.value.label,
      },
      {
        label: 'Frame Diff Monitor',
        value: `${activeFrameDiff.value} px`,
        note: 'Changed pixels compared to previous frame',
      },
      {
        label: 'Layer Status',
        value: `${store.layerCount} / ${store.lockedLayerCount} locked`,
        note: store.activeLayer?.name || 'No layer selected',
      },
      {
        label: 'Version Nodes',
        value: `${store.snapshotCount} nodes`,
        note: 'Can reapply anytime after recording progress',
      },
    ]
  })

  const currentStage = computed(() => stageNarrative[normalizeView(activeView.value)] || stageNarrative.overview)
  const primaryMissionFocus = computed(() => currentStage.value.focus)
  const flowStages = computed(() => stageFlowTemplate.map(stage => ({
    ...stage,
    active: activeView.value === stage.id,
  })))

  const continuityHighlights = computed(() => {
    const latestSnapshot = store.snapshots[0]
    return [
      {
        label: 'Latest Version',
        value: latestSnapshot?.label || 'Not saved manually yet',
        detail: latestSnapshot?.note || 'Initial draft generated',
      },
      {
        label: 'Frame Timeline & Layers',
        value: `${store.frameCount} frames / ${store.layerCount} layers`,
        detail: `Current layer: ${store.activeLayer?.name || 'Not selected'} · ${store.activeLayerLocked ? 'locked' : 'editable'}`,
      },
      {
        label: 'Export Direction',
        value: exportPresetMeta.value.label,
        detail: predictedExportText.value,
      },
    ]
  })

  function normalizeView (view = 'overview') {
    return ['overview', 'workspace', 'output'].includes(view) ? view : 'overview'
  }

  function navigateToView (view = 'overview', { skipRoute = false } = {}) {
    const next = normalizeView(view)
    activeView.value = next
    if (skipRoute) return
    const targetPath = viewPaths[next] || viewPaths.overview
    if (router.currentRoute.value.path !== targetPath) {
      router.push(targetPath)
    }
  }

  const keyMap = {
    'b': 'pencil',
    'e': 'eraser',
    'g': 'fill',
    'i': 'picker',
    's': 'select',
    'r': 'rectangle',
    'c': 'circle',
    'l': 'line',
    'v': 'move',
    'x': 'colorReplace',
    'z': () => store.undo(),
    'Z': () => store.redo(),
    'y': () => store.redo(),
    '[': () => store.setZoom(Math.max(1, store.canvas.zoom - 0.5)),
    ']': () => store.setZoom(Math.min(4, store.canvas.zoom + 0.5)),
    'h': () => store.toggleGrid(),
    't': () => store.toggleTileMode(),
    'n': () => store.addLayer(),
    'd': () => {
      if (store.activeFrame) store.duplicateFrame(store.activeFrame.id)
    },
    'o': () => {
      store.onionSkin = !store.onionSkin
    },
    'Delete': () => {
      if (store.hasActiveSelection) store.clearSelection()
    },
  }

  function handleKeyDown (event) {
    if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') return
    const action = keyMap[event.key]
    if (!action) return
    event.preventDefault()
    if (typeof action === 'function') {
      action()
    } else {
      store.setTool(action)
    }
  }

  onMounted(async () => {
    activeView.value = normalizeView(props.initialView)
    await store.hydrate()
    customColor.value = store.customColor
    window.addEventListener('pointerup', endPointerPaint)
    window.addEventListener('keydown', handleKeyDown)
    previewCursor.value = store.activeFrameIndex
    resetPreviewLoop()
  })

  onBeforeUnmount(() => {
    window.removeEventListener('pointerup', endPointerPaint)
    window.removeEventListener('keydown', handleKeyDown)
    stopPreviewLoop()
  })

  watch(() => store.previewFps, () => resetPreviewLoop())
  watch(() => store.frameCount, () => {
    previewCursor.value = 0
    resetPreviewLoop()
  })
  watch(() => store.activeFrameIndex, value => {
    if (!playingPreview.value) {
      previewCursor.value = value
    }
  })
  watch(() => store.customColor, value => {
    customColor.value = value
  })
  watch(
    () => props.initialView,
    value => {
      activeView.value = normalizeView(value)
    },
    { immediate: true },
  )

  function stopPreviewLoop () {
    if (previewTimer) {
      clearInterval(previewTimer)
      previewTimer = null
    }
  }

  function resetPreviewLoop () {
    stopPreviewLoop()
    if (!playingPreview.value || store.frameCount <= 1) {
      return
    }

    previewTimer = setInterval(() => {
      previewCursor.value = (previewCursor.value + 1) % store.frameCount
    }, Math.max(120, Math.round(1000 / Math.max(store.previewFps, 1))))
  }

  function togglePlayback () {
    playingPreview.value = !playingPreview.value
    if (!playingPreview.value) {
      previewCursor.value = store.activeFrameIndex
    }
    resetPreviewLoop()
  }

  function checkerColor (x, y) {
    return (x + y) % 2 === 0 ? '#15191f' : '#0f1318'
  }

  function hexToRgba (hex = '', alpha = 0.34) {
    const text = String(hex || '').trim()
    if (!/^#[0-9A-Fa-f]{6}$/.test(text)) return ''
    const r = Number.parseInt(text.slice(1, 3), 16)
    const g = Number.parseInt(text.slice(3, 5), 16)
    const b = Number.parseInt(text.slice(5, 7), 16)
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
  }

  function colorAt (frameIndex, x, y) {
    if (frameIndex < 0 || frameIndex >= store.frames.length) return ''
    return store.resolveCompositeColor(frameIndex, x, y)
  }

  function cellStyle (x, y) {
    const current = colorAt(store.activeFrameIndex, x, y)
    const previous = store.onionSkin ? colorAt(store.activeFrameIndex - 1, x, y) : ''
    const next = store.onionSkin ? colorAt(store.activeFrameIndex + 1, x, y) : ''
    const style = {
      background: current || checkerColor(x, y),
      borderColor: '#24303d',
    }

    if (!current && (previous || next)) {
      const left = previous ? hexToRgba(previous, 0.32) : checkerColor(x, y)
      const right = next ? hexToRgba(next, 0.32) : checkerColor(x, y)
      style.background = `linear-gradient(135deg, ${left} 0%, ${right} 100%)`
      style.borderColor = '#3d4a59'
    }

    return style
  }

  function renderFramePreview (frameIndex, scale = 6) {
    if (typeof document === 'undefined' || frameIndex < 0 || frameIndex >= store.frameCount) return ''
    const width = store.canvas.width
    const height = store.canvas.height
    const canvas = document.createElement('canvas')
    canvas.width = width * scale
    canvas.height = height * scale
    const context = canvas.getContext('2d')
    if (!context) return ''

    context.clearRect(0, 0, canvas.width, canvas.height)
    context.fillStyle = '#0c1116'
    context.fillRect(0, 0, canvas.width, canvas.height)

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const color = store.resolveCompositeColor(frameIndex, x, y)
        if (!color) continue
        context.fillStyle = color
        context.fillRect(x * scale, y * scale, scale, scale)
      }
    }

    return canvas.toDataURL('image/png')
  }

  function renderSpritePreview () {
    if (typeof document === 'undefined' || !store.frameCount) return ''
    const width = store.canvas.width
    const height = store.canvas.height
    const scale = exportPresetMeta.value.scale || 6
    const canvas = document.createElement('canvas')
    canvas.width = width * store.frameCount * scale
    canvas.height = height * scale
    const context = canvas.getContext('2d')
    if (!context) return ''

    context.clearRect(0, 0, canvas.width, canvas.height)
    context.fillStyle = '#0c1116'
    context.fillRect(0, 0, canvas.width, canvas.height)

    for (let frameIndex = 0; frameIndex < store.frameCount; frameIndex += 1) {
      const xOffset = frameIndex * width * scale
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const color = store.resolveCompositeColor(frameIndex, x, y)
          if (!color) continue
          context.fillStyle = color
          context.fillRect(xOffset + x * scale, y * scale, scale, scale)
        }
      }
    }

    return canvas.toDataURL('image/png')
  }

  function frameDiff (frameIndex = 0) {
    if (frameIndex <= 0 || frameIndex >= store.frameCount) return 0
    let diff = 0
    for (let y = 0; y < store.canvas.height; y += 1) {
      for (let x = 0; x < store.canvas.width; x += 1) {
        if (colorAt(frameIndex, x, y) !== colorAt(frameIndex - 1, x, y)) {
          diff += 1
        }
      }
    }
    return diff
  }

  function onRenameFile (event) {
    store.renameFile(event.target.value)
  }

  function onResolutionChange (event) {
    store.setResolution(Number(event.target.value || 24))
  }

  function onZoomChange (event) {
    store.setZoom(Number(event.target.value || 2))
  }

  function onPreviewFpsChange (event) {
    store.setPreviewFps(Number(event.target.value || 8))
  }

  function onExportPresetChange (event) {
    store.setExportPreset(event.target.value)
  }

  function onBlendChange (layerId, event) {
    store.setLayerBlendMode(layerId, event.target.value)
  }

  function beginPointerPaint (x, y) {
    pointerPainting.value = true
    store.beginStroke()
    store.applyToolOnCell(x, y)
  }

  function paintOnHover (x, y) {
    if (!pointerPainting.value) return
    if (store.activeTool === 'fill' || store.activeTool === 'picker' || store.activeTool === 'select') return
    store.applyToolOnCell(x, y)
  }

  function endPointerPaint () {
    if (pointerPainting.value) store.endStroke()
    pointerPainting.value = false
  }

  function addCustomColor () {
    const ok = store.addCustomColor(customColor.value)
    if (ok) {
      customColor.value = store.customColor
    }
  }

  function onSaveSnapshot () {
    store.saveSnapshot(`Manual anchor ${store.snapshotCount + 1}`)
  }

  function onRestoreSnapshot (snapshotId) {
    store.restoreSnapshot(snapshotId)
  }

  function handleExportSprite () {
    if (!store.frameCount || typeof document === 'undefined') return
    const scale = exportPresetMeta.value.scale || 6
    const width = store.canvas.width
    const height = store.canvas.height
    const canvas = document.createElement('canvas')
    canvas.width = width * store.frameCount * scale
    canvas.height = height * scale
    const context = canvas.getContext('2d')
    if (!context) {
      store.setStatus('Export failed: Unable to create offscreen canvas.')
      return
    }

    context.clearRect(0, 0, canvas.width, canvas.height)
    context.fillStyle = '#0c1116'
    context.fillRect(0, 0, canvas.width, canvas.height)

    for (let frameIndex = 0; frameIndex < store.frameCount; frameIndex += 1) {
      const xOffset = frameIndex * width * scale
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const color = store.resolveCompositeColor(frameIndex, x, y)
          if (!color) continue
          context.fillStyle = color
          context.fillRect(xOffset + x * scale, y * scale, scale, scale)
        }
      }
    }

    const dataUrl = canvas.toDataURL('image/png')
    store.setExportResult({
      dataUrl,
      width: canvas.width,
      height: canvas.height,
      frameCount: store.frameCount,
      scale,
      fileName: store.fileName,
    })
    store.saveSnapshot(`Export anchor ${store.exportCount}`)
  }

  function handleStageAction () {
    const stage = normalizeView(activeView.value)
    if (stage === 'overview') {
      navigateToView('workspace')
      return
    }
    if (stage === 'workspace') {
      handleExportSprite()
      navigateToView('output')
      return
    }
    navigateToView('overview')
  }

  function formatStamp (value) {
    const date = new Date(Number(value || Date.now()))
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  }
</script>

<style scoped>
.bit-shell {
  --bg: #06090d;
  --panel: rgba(10, 14, 19, 0.92);
  --panel-soft: rgba(14, 20, 27, 0.92);
  --line: #1e2631;
  --line-strong: #334456;
  --text: #dde7f5;
  --text-muted: #8191a4;
  --accent: #77ff6a;
  --accent-soft: #1a4021;
  --cyan: #54d4ff;
  --blue-soft: #112638;
  min-height: 100vh;
  padding: 18px;
  padding-bottom: 150px;
  color: var(--text);
  font-family: 'JetBrains Mono', 'IBM Plex Mono', 'Cascadia Code', 'SFMono-Regular', Consolas, monospace;
  background:
    radial-gradient(circle at 14% 0%, rgba(39, 88, 143, 0.2) 0%, transparent 26%),
    radial-gradient(circle at 90% 4%, rgba(89, 255, 142, 0.12) 0%, transparent 18%),
    linear-gradient(180deg, #081019 0%, #05070a 100%);
}

.panel-line {
  border: 1px solid var(--line);
  background: var(--panel);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.02);
}

.mission-bar {
  display: grid;
  grid-template-columns: 1.1fr 1fr 1.4fr;
  gap: 16px;
  padding: 16px;
  margin-bottom: 16px;
}

.stage-summary {
  margin-bottom: 16px;
  padding: 20px;
  display: grid;
  gap: 18px;
}

.stage-summary-body {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 16px;
  align-items: stretch;
}

.stage-summary-main {
  display: grid;
  gap: 10px;
}

.stage-pill {
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.2em;
  font-size: 0.72rem;
  color: var(--text-muted);
}

.stage-summary-copy h2 {
  margin: 0;
  font-size: 1.35rem;
}

.stage-subtitle,
.stage-focus,
.stage-note {
  margin: 0;
  color: #d2dee5;
  font-size: 0.85rem;
  line-height: 1.55;
}

.stage-focus {
  font-style: italic;
  color: #f7ffe9;
}

.stage-summary-actions {
  display: grid;
  gap: 10px;
}

.stage-summary-cta {
  display: grid;
  gap: 4px;
  align-items: end;
}

.stage-summary-cta small {
  color: var(--text-muted);
}

.stage-step-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 10px;
}

.stage-step {
  padding: 12px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: rgba(15, 21, 29, 0.85);
  display: grid;
  gap: 4px;
}

.stage-step span {
  font-size: 0.72rem;
  letter-spacing: 0.12em;
  color: var(--text-muted);
}

.stage-step p {
  margin: 0;
  font-size: 0.85rem;
  color: #eef2ff;
}

.stage-step small {
  color: #9db3cd;
  font-size: 0.72rem;
}

.stage-step.active {
  border-color: var(--cyan);
  background: rgba(12, 24, 38, 0.95);
  box-shadow: 0 0 0 1px rgba(84, 212, 255, 0.25);
}

.continuity-card {
  display: grid;
  gap: 12px;
  padding: 14px;
}

.continuity-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 10px;
}

.continuity-list li {
  border: 1px solid var(--line);
  border-radius: 6px;
  padding: 10px;
  background: rgba(9, 13, 19, 0.96);
  display: grid;
  gap: 4px;
}

.continuity-list strong {
  font-size: 0.66rem;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.continuity-list p {
  margin: 0;
  font-size: 0.9rem;
  color: #eef3ff;
}

.continuity-list small {
  color: #95a6bb;
  font-size: 0.7rem;
}

.continuity-actions {
  display: grid;
  gap: 4px;
}

.view-switch {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 16px;
}

.view-switch-btn {
  border: 1px solid var(--line-strong);
  background: #0b1016;
  color: var(--text);
  padding: 10px 14px;
  font: inherit;
  cursor: pointer;
}

.view-switch-btn.active {
  border-color: var(--accent);
  color: #0b1117;
  background: var(--accent);
}

.identity-block {
  display: grid;
  align-content: start;
  gap: 6px;
}

.kicker {
  margin: 0;
  color: var(--text-muted);
  font-size: 0.72rem;
  letter-spacing: 0.18em;
}

h1 {
  margin: 0;
  font-size: clamp(1.5rem, 2.8vw, 2.15rem);
  color: #f4f8ff;
}

.subline {
  margin: 0;
  color: #95a6bb;
  line-height: 1.55;
  font-size: 0.84rem;
}

.mission-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.mission-card,
.monitor-card {
  display: grid;
  gap: 4px;
  padding: 12px;
  border: 1px solid var(--line);
  background: rgba(11, 16, 22, 0.9);
}

.mission-card span,
.monitor-card span,
.panel-head,
.version-row small,
.feed-row small,
.canvas-head,
.status-pill {
  color: var(--text-muted);
  font-size: 0.72rem;
  letter-spacing: 0.05em;
}

.mission-card strong,
.monitor-card strong {
  font-size: 0.98rem;
  color: #f3f8ff;
}

.topbar-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  align-content: start;
}

.mini-field {
  display: grid;
  gap: 4px;
  color: var(--text-muted);
  font-size: 0.72rem;
}

.mini-field input,
.mini-field select,
.palette-actions input,
.blend {
  height: 36px;
  border: 1px solid var(--line-strong);
  background: #070b10;
  color: var(--text);
  padding: 0 10px;
  font: inherit;
}

.action-pair {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  grid-column: 1 / -1;
}

.production-grid {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr) 300px;
  gap: 16px;
}

.left-rail,
.right-rail,
.stage-rail {
  display: grid;
  gap: 16px;
  align-content: start;
}

.preview-row {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) 320px;
  gap: 16px;
}

.live-card,
.export-card,
.brief-card,
.palette-card,
.version-card,
.layers-card,
.feed-card,
.editor-stage,
.timeline-card {
  padding: 14px;
}

.timeline-card {
  margin-bottom: 40px;
}

.view-workspace .brief-card,
.view-workspace .version-card,
.view-workspace .export-card {
  display: none;
}

.view-output .palette-card,
.view-output .editor-stage,
.view-output .timeline-card,
.view-output .layers-card {
  display: none;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.panel-head h2 {
  margin: 0;
  color: #eef5ff;
  font-size: 0.92rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.panel-head.compact {
  margin-bottom: 8px;
}

.brief-lead,
.export-note,
.export-meta,
.status-inline,
.focus-copy,
.status-text,
.feed-row p,
.version-row p {
  margin: 0;
  line-height: 1.55;
  color: #b2c1d4;
  font-size: 0.82rem;
}

.brief-list,
.focus-list {
  margin: 12px 0 0;
  padding-left: 18px;
  display: grid;
  gap: 8px;
  color: #c7d3e4;
  font-size: 0.8rem;
}

.palette-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(20px, 1fr));
  gap: 7px;
}

.swatch {
  height: 22px;
  border: 1px solid #1a2028;
  padding: 0;
  cursor: pointer;
}

.swatch.active {
  border-color: #ffffff;
  box-shadow: 0 0 0 1px var(--cyan);
}

.palette-actions {
  margin-top: 10px;
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 8px;
}

.version-list,
.feed-list,
.layer-list {
  display: grid;
  gap: 10px;
}

.version-row,
.feed-row,
.layer-row {
  border: 1px solid var(--line);
  background: rgba(8, 12, 18, 0.96);
  padding: 10px;
}

.version-row {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 10px;
  align-items: center;
}

.tiny-restore {
  width: 62px;
}

.live-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.status-pill {
  border: 1px solid var(--line);
  padding: 6px 8px;
  background: #0b1118;
}

.live-grid {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: 14px;
}

.preview-stage,
.export-preview-box,
.thumb-shell {
  border: 1px solid var(--line);
  background:
    linear-gradient(180deg, rgba(10, 16, 22, 0.96) 0%, rgba(6, 8, 12, 0.98) 100%),
    linear-gradient(90deg, rgba(255, 255, 255, 0.04) 1px, transparent 1px),
    linear-gradient(rgba(255, 255, 255, 0.04) 1px, transparent 1px);
  background-size: auto, 12px 12px, 12px 12px;
  display: grid;
  place-items: center;
  min-height: 220px;
  overflow: hidden;
}

.preview-stage img,
.export-preview-box img,
.thumb-shell img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  image-rendering: pixelated;
}

.monitor-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.editor-stage {
  display: grid;
  gap: 14px;
}

.editor-head {
  display: grid;
  gap: 6px;
}

.editor-metrics {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  color: #9fb0c5;
  font-size: 0.76rem;
}

.editor-body {
  display: grid;
  grid-template-columns: 88px minmax(0, 1fr) 240px;
  gap: 12px;
}

.toolbox {
  display: grid;
  grid-auto-rows: minmax(58px, auto);
}

.tool-btn {
  border: 0;
  border-bottom: 1px solid var(--line);
  background: #0b1118;
  color: var(--text-muted);
  display: grid;
  place-items: center;
  gap: 2px;
  font-size: 0.72rem;
  cursor: pointer;
}

.tool-btn:last-child {
  border-bottom: 0;
}

.tool-btn .glyph {
  font-size: 1.08rem;
  color: #e1efff;
}

.tool-btn.active {
  color: #ecf6ff;
  background: linear-gradient(180deg, rgba(27, 60, 92, 0.95) 0%, rgba(15, 28, 42, 0.95) 100%);
  box-shadow: inset 0 0 0 1px var(--cyan);
}

.canvas-panel {
  border: 1px solid var(--line);
  background: rgba(9, 13, 19, 0.96);
  display: grid;
  grid-template-rows: auto 1fr;
}

.canvas-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--line);
}

.canvas-wrap {
  overflow: auto;
  padding: 12px;
  min-height: 460px;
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
  padding: 0;
  cursor: crosshair;
  background: #0f141b;
}

.focus-card {
  padding: 12px;
  align-content: start;
}

.timeline-actions {
  display: flex;
  gap: 8px;
}

.filmstrip-track {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(132px, 1fr));
  gap: 10px;
}

.filmstrip-card {
  border: 1px solid var(--line);
  background: rgba(8, 12, 18, 0.96);
  padding: 8px;
  display: grid;
  gap: 8px;
  cursor: pointer;
  color: var(--text);
}

.filmstrip-card.active {
  border-color: var(--cyan);
  background: rgba(14, 28, 42, 0.96);
}

.thumb-shell {
  min-height: 92px;
}

.filmstrip-meta {
  display: grid;
  gap: 2px;
  justify-items: start;
}

.filmstrip-meta strong {
  font-size: 0.84rem;
}

.filmstrip-meta small,
.filmstrip-meta span {
  color: var(--text-muted);
  font-size: 0.72rem;
}

.layer-row {
  display: grid;
  gap: 8px;
}

.layer-row.active {
  border-color: var(--cyan);
}

.row-main {
  border: 0;
  background: transparent;
  color: var(--text);
  text-align: left;
  cursor: pointer;
  display: grid;
  gap: 2px;
  font: inherit;
}

.row-main small {
  color: var(--text-muted);
  font-size: 0.72rem;
}

.layer-actions {
  display: grid;
  grid-template-columns: 44px 44px 1fr;
  gap: 6px;
}

.blend {
  width: 100%;
  min-width: 0;
}

.line-btn {
  height: 36px;
  border: 1px solid var(--line-strong);
  background: #0b1016;
  color: #d7e3f0;
  padding: 0 10px;
  font: inherit;
  cursor: pointer;
}

.line-btn.active {
  border-color: var(--cyan);
  background: var(--blue-soft);
}

.line-btn.accent {
  border-color: #2f8e45;
  color: #d5ffda;
  background: linear-gradient(180deg, #12401f 0%, #0b2813 100%);
}

.line-btn.tiny {
  width: 44px;
  min-width: 44px;
  padding: 0;
}

.block-link {
  display: grid;
  place-items: center;
  text-decoration: none;
  margin-top: 10px;
}

.status-text {
  padding: 10px;
  border: 1px solid var(--line);
  background: #0a1118;
}

.empty-preview,
.empty-box {
  display: grid;
  place-items: center;
  min-height: 92px;
  color: var(--text-muted);
  font-size: 0.78rem;
  text-align: center;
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

@media (max-width: 1360px) {
  .mission-bar,
  .production-grid,
  .preview-row,
  .editor-body,
  .live-grid {
    grid-template-columns: 1fr;
  }

  .mission-grid {
    grid-template-columns: 1fr;
  }

  .toolbox {
    grid-template-columns: repeat(5, minmax(0, 1fr));
    grid-auto-rows: auto;
  }

  .tool-btn {
    min-height: 54px;
    border-bottom: 0;
    border-right: 1px solid var(--line);
  }

  .tool-btn:last-child {
    border-right: 0;
  }
}

@media (max-width: 720px) {
  .bit-shell {
    padding: 10px;
    padding-bottom: 150px;
  }

  .view-switch {
    display: grid;
    grid-template-columns: 1fr;
  }

  .topbar-actions,
  .action-pair,
  .palette-actions,
  .timeline-actions,
  .monitor-grid,
  .filmstrip-track,
  .layer-actions {
    grid-template-columns: 1fr;
    display: grid;
  }

  .editor-metrics,
  .live-actions {
    flex-direction: column;
    align-items: flex-start;
  }

  .stage-summary {
    padding: 14px;
  }

  .stage-step-grid {
    grid-template-columns: 1fr;
  }
}
</style>
