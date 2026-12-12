import { defineStore } from 'pinia'
import {
  createBlankFrame,
  createBlankLayer,
  duplicateFrame as duplicateFramePayload,
  fetchBitCanvasState,
  persistBitCanvasState,
  resizeGrid,
} from '@/apps/bit-canvas/services/mockApi'
import { eventBus } from '@/shared/controller'
import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()
const TOOL_SET = new Set(['pencil', 'eraser', 'fill', 'picker', 'select', 'rectangle', 'circle', 'line', 'move', 'colorReplace'])
const BLEND_SET = new Set(['normal', 'multiply', 'screen'])
const BRUSH_SET = new Set(['1px', '2px', '3px', 'circle', 'diamond'])
const SYMMETRY_SET = new Set(['none', 'x', 'y', 'both'])

function hexToRgb (hex) {
  const normalized = toColorHex(hex)
  if (!normalized) {
    return null
  }
  return { r: Number.parseInt(normalized.slice(1, 3), 16), g: Number.parseInt(normalized.slice(3, 5), 16), b: Number.parseInt(normalized.slice(5, 7), 16) }
}

let persistTimer = null

function clamp (value, min, max) {
  const number = Number(value)
  if (!Number.isFinite(number)) {
    return min
  }
  return Math.max(min, Math.min(max, number))
}

function toText (value, fallback = '') {
  const text = String(value || '').trim()
  return text || fallback
}

function toColorHex (value, fallback = '') {
  const text = String(value || '').trim().toUpperCase()
  if (/^#[0-9A-F]{6}$/.test(text)) {
    return text
  }
  if (/^#[0-9A-F]{3}$/.test(text)) {
    const [, a, b, c] = text
    return `#${a}${a}${b}${b}${c}${c}`
  }
  return fallback
}

function makeId (prefix = 'id') {
  const random = randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).slice(2, 8)
  return `${prefix}-${Date.now()}-${random}`
}

function createEmptyGrid (width, height, fill = '') {
  return Array.from({ length: width * height }, () => fill)
}

function cloneValue (value) {
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value)
    } catch {
      // fall through
    }
  }
  return JSON.parse(JSON.stringify(value))
}

function rgbToHex ({ r = 0, g = 0, b = 0 } = {}) {
  const rr = clamp(Math.round(r), 0, 255).toString(16).padStart(2, '0')
  const gg = clamp(Math.round(g), 0, 255).toString(16).padStart(2, '0')
  const bb = clamp(Math.round(b), 0, 255).toString(16).padStart(2, '0')
  return `#${rr}${gg}${bb}`.toUpperCase()
}

function blendChannel (base = 0, top = 0, mode = 'normal') {
  if (mode === 'multiply') {
    return Math.round((base * top) / 255)
  }
  if (mode === 'screen') {
    return Math.round(255 - ((255 - base) * (255 - top)) / 255)
  }
  return top
}

function blendHex (baseHex = '', topHex = '', mode = 'normal', opacity = 1) {
  const top = hexToRgb(topHex)
  if (!top) {
    return baseHex
  }

  const alpha = clamp(opacity, 0, 1)
  if (!baseHex) {
    if (alpha >= 0.999) {
      return topHex
    }
    return rgbToHex({
      r: top.r * alpha,
      g: top.g * alpha,
      b: top.b * alpha,
    })
  }

  const base = hexToRgb(baseHex)
  if (!base) {
    return topHex
  }

  const blended = {
    r: blendChannel(base.r, top.r, mode),
    g: blendChannel(base.g, top.g, mode),
    b: blendChannel(base.b, top.b, mode),
  }

  return rgbToHex({
    r: base.r + (blended.r - base.r) * alpha,
    g: base.g + (blended.g - base.g) * alpha,
    b: base.b + (blended.b - base.b) * alpha,
  })
}

function workspacePayloadOf (store) {
  return {
    fileName: store.fileName,
    canvas: {
      width: store.canvas.width,
      height: store.canvas.height,
      zoom: store.canvas.zoom,
    },
    palette: store.palette,
    activeColor: store.activeColor,
    customColor: store.customColor,
    activeTool: store.activeTool,
    onionSkin: store.onionSkin,
    activeFrameIndex: store.activeFrameIndex,
    activeLayerId: store.activeLayerId,
    statusText: store.statusText,
    exportCount: store.exportCount,
    drawCount: store.drawCount,
    fillCount: store.fillCount,
    eraseCount: store.eraseCount,
    pickerCount: store.pickerCount,
    addLayerCount: store.addLayerCount,
    addFrameCount: store.addFrameCount,
    exportPreset: store.exportPreset,
    previewFps: store.previewFps,
    frames: store.frames,
    lastExport: store.lastExport,
  }
}

function payloadOf (store) {
  return {
    ...workspacePayloadOf(store),
    activityLog: store.activityLog,
    snapshots: store.snapshots,
  }
}

function schedulePersist (store, delay = 120) {
  if (persistTimer) {
    clearTimeout(persistTimer)
  }

  persistTimer = setTimeout(() => {
    store.persist().catch(() => {})
  }, delay)
}

function cellIndex (width, height, x, y) {
  if (x < 0 || y < 0 || x >= width || y >= height) {
    return -1
  }
  return y * width + x
}

export const useBitCanvasStore = defineStore('bit-canvas-app', {
  state: () => ({
    loading: false,
    hydrated: false,
    error: '',
    fileName: 'hero_idle_01',
    canvas: {
      width: 24,
      height: 24,
      zoom: 2,
    },
    palette: [],
    activeColor: '#72FF4F',
    secondaryColor: '#1A1A2E',
    customColor: '#FF9F1C',
    activeTool: 'pencil',
    activeBrush: '1px',
    symmetryMode: 'none',
    tileMode: false,
    onionSkin: true,
    showGrid: true,
    gridColor: 'rgba(255,255,255,0.08)',
    activeFrameIndex: 0,
    activeLayerId: '',
    statusText: 'Loading...',
    exportCount: 0,
    drawCount: 0,
    strokeActive: false,
    strokeCellKeys: [],
    lastStrokePixelCount: 0,
    strokeFrameIds: [],
    addedFrameIds: [],
    drawnFrameIds: [],
    frameMutationCount: 0,
    fillCount: 0,
    eraseCount: 0,
    pickerCount: 0,
    addLayerCount: 0,
    addFrameCount: 0,
    undoCount: 0,
    redoCount: 0,
    exportPreset: 'sprite-strip',
    previewFps: 8,
    activityLog: [],
    snapshots: [],
    frames: [],
    tags: [],
    lastExport: {
      dataUrl: '',
      width: 0,
      height: 0,
      frameCount: 0,
      scale: 1,
      fileName: '',
    },
    undoStack: [],
    redoStack: [],
    maxUndoSteps: 80,
    selection: null,
    selectionClipboard: null,
    shapePreview: null,
  }),
  getters: {
    frameCount (state) {
      return state.frames.length
    },
    activeFrame (state) {
      return state.frames[state.activeFrameIndex] || null
    },
    layers () {
      return this.activeFrame?.layers || []
    },
    layerCount () {
      return this.layers.length
    },
    activeLayer () {
      return this.layers.find(layer => layer.id === this.activeLayerId) || this.layers[0] || null
    },
    paintedPixelCount () {
      const frame = this.activeFrame
      if (!frame) {
        return 0
      }

      let count = 0
      for (const layer of frame.layers) {
        for (const color of layer.grid || []) {
          if (color) {
            count += 1
          }
        }
      }
      return count
    },
    visibleLayerCount () {
      return this.layers.filter(layer => layer.visible).length
    },
    activeLayerLocked () {
      return this.activeLayer?.locked === true
    },
    lockedLayerCount () {
      return this.layers.filter(layer => layer.locked).length
    },
    snapshotCount (state) {
      return state.snapshots.length
    },
    undoDepth (state) {
      return state.undoStack.length
    },
    redoDepth (state) {
      return state.redoStack.length
    },
    canUndo (state) {
      return state.undoStack.length > 0
    },
    canRedo (state) {
      return state.redoStack.length > 0
    },
    hasActiveSelection (state) {
      return state.selection !== null
    },
    tagCount (state) {
      return state.tags.length
    },
    activityPreview (state) {
      return state.activityLog.slice(0, 8)
    },
    sessionActive (state) {
      return state.hydrated && state.frames && state.frames.length > 0
    },
  },
  actions: {
    async hydrate (force = false) {
      if (this.loading) {
        return
      }
      if (this.hydrated && !force) {
        return
      }

      this.loading = true
      try {
        const state = await fetchBitCanvasState()
        this.applyHydratedState(state)
        this.ensureSelectionSafe()
        this.seedSessionMemory()
        this.hydrated = true
      } finally {
        this.loading = false
      }
    },
    applyHydratedState (state = {}) {
      this.fileName = state.fileName
      this.canvas = state.canvas
      this.palette = state.palette
      this.activeColor = state.activeColor
      this.secondaryColor = state.secondaryColor || '#1A1A2E'
      this.customColor = state.customColor
      this.activeTool = state.activeTool
      this.activeBrush = state.activeBrush || '1px'
      this.symmetryMode = state.symmetryMode || 'none'
      this.tileMode = state.tileMode || false
      this.onionSkin = state.onionSkin
      this.showGrid = state.showGrid === undefined ? true : state.showGrid
      this.gridColor = state.gridColor || 'rgba(255,255,255,0.08)'
      this.activeFrameIndex = state.activeFrameIndex
      this.activeLayerId = state.activeLayerId
      this.statusText = state.statusText
      this.exportCount = state.exportCount
      this.drawCount = state.drawCount
      this.fillCount = state.fillCount
      this.eraseCount = state.eraseCount
      this.pickerCount = state.pickerCount
      this.addLayerCount = state.addLayerCount
      this.addFrameCount = state.addFrameCount
      this.undoCount = state.undoCount || 0
      this.redoCount = state.redoCount || 0
      this.exportPreset = state.exportPreset || 'sprite-strip'
      this.previewFps = clamp(state.previewFps ?? 8, 4, 16)
      this.activityLog = Array.isArray(state.activityLog) ? state.activityLog : []
      this.snapshots = Array.isArray(state.snapshots) ? state.snapshots : []
      this.tags = Array.isArray(state.tags) ? state.tags : []
      this.frames = state.frames
      this.lastExport = state.lastExport
      this.undoStack = []
      this.redoStack = []
      this.selection = null
      this.selectionClipboard = null
      this.shapePreview = null
    },
    ensureSelectionSafe () {
      if (this.frames.length === 0) {
        this.frames = [createBlankFrame(this.canvas.width, this.canvas.height, [], 0)]
      }

      this.activeFrameIndex = clamp(this.activeFrameIndex, 0, this.frames.length - 1)
      const frame = this.activeFrame
      if (!frame?.layers?.length) {
        frame.layers = [createBlankLayer(this.canvas.width, this.canvas.height, 0)]
      }

      const exists = frame.layers.some(layer => layer.id === this.activeLayerId)
      if (!exists) {
        this.activeLayerId = frame.layers[0]?.id || ''
      }
    },
    async persist () {
      try {
        await persistBitCanvasState(payloadOf(this))
        this.error = ''
      } catch {
        this.error = 'Failed to save. Please check network and retry.'
        setTimeout(() => {
          this.error = ''
        }, 4000)
      }
    },
    setStatus (text = '') {
      this.statusText = toText(text, this.statusText)
    },
    logActivity (type = 'note', title = 'Activity Log', detail = '') {
      this.activityLog = [
        {
          id: makeId('bit-log'),
          type,
          title: toText(title, 'Activity Log'),
          detail: toText(detail, this.statusText),
          createdAt: Date.now(),
        },
        ...this.activityLog,
      ].slice(0, 24)
    },
    seedSessionMemory () {
      let dirty = false
      if (this.activityLog.length === 0) {
        this.logActivity('boot', 'Pixel station loaded', `${this.fileName}.png · ${this.canvas.width}x${this.canvas.height}`)
        dirty = true
      }
      if (this.snapshots.length === 0) {
        this.snapshots = [{
          id: makeId('bit-snapshot'),
          label: 'Initial Draft',
          note: `${this.frameCount} frames / ${this.layerCount} layers / ${this.canvas.width}x${this.canvas.height}`,
          createdAt: Date.now(),
          payload: cloneValue(workspacePayloadOf(this)),
        }]
        dirty = true
      }
      if (dirty) {
        schedulePersist(this)
      }
    },
    async resetWorkspace (seedState = null) {
      try { localStorage.removeItem('fakeapps:bit-canvas:v2') } catch {}
      this.hydrated = false
      this.loading = false
      this.error = ''
      this.undoStack = []
      this.redoStack = []
      this.snapshots = []
      this.activityLog = []
      this.selection = null
      this.selectionClipboard = null
      this.shapePreview = null
      this.drawCount = 0
      this.strokeActive = false
      this.strokeCellKeys = []
      this.lastStrokePixelCount = 0
      this.strokeFrameIds = []
      this.addedFrameIds = []
      this.drawnFrameIds = []
      this.frameMutationCount = 0
      this.fillCount = 0
      this.eraseCount = 0
      this.pickerCount = 0
      this.addLayerCount = 0
      this.addFrameCount = 0
      this.undoCount = 0
      this.redoCount = 0
      this.exportCount = 0
      this.tags = []
      this.lastExport = { dataUrl: '', width: 0, height: 0, frameCount: 0, scale: 1, fileName: '' }
      if (seedState) {
        const defaults = {
          fileName: 'untitled',
          canvas: { width: 16, height: 16, zoom: 3 },
          palette: ['#000000','#ffffff','#0AC2FF','#56E6B6','#72FF4F','#FFF066','#FFBF46','#FF7A59','#FF4D6D','#FF7DE9','#B38BFF','#6D5CFF','#27303A','#5F6B75','#A4AFBB','#D7DBE0','#FF9F1C','#8A4F2D','#C68F59','#F4D19C','#C4F1FF','#121212','#3D4C59','#7C8893'],
          activeColor: '#72FF4F',
          secondaryColor: '#1A1A2E',
          customColor: '#FF9F1C',
          activeTool: 'pencil',
          activeBrush: '1px',
          symmetryMode: 'none',
          tileMode: false,
          onionSkin: true,
          showGrid: true,
          gridColor: 'rgba(255,255,255,0.08)',
          activeFrameIndex: 0,
          activeLayerId: '',
          statusText: 'Reset.',
          exportPreset: 'sprite-strip',
          previewFps: 8,
          frames: [],
          drawCount: 0,
          fillCount: 0,
          eraseCount: 0,
          pickerCount: 0,
          addLayerCount: 0,
          addFrameCount: 0,
          undoCount: 0,
          redoCount: 0,
          exportCount: 0,
        }
        const merged = { ...defaults, ...seedState }
        if (merged.canvas) {
          merged.canvas = { ...defaults.canvas, ...seedState.canvas }
        }
        const w = merged.canvas.width
        const h = merged.canvas.height
        const gridSize = w * h
        if (Array.isArray(merged.frames)) {
          merged.frames = merged.frames.map(frame => {
            if (!frame.layers) return frame
            return {
              ...frame,
              layers: frame.layers.map(layer => {
                const grid = Array.isArray(layer.grid) ? [...layer.grid] : []
                while (grid.length < gridSize) grid.push('')
                if (grid.length > gridSize) grid.length = gridSize
                return { ...layer, grid }
              })
            }
          })
        }
        this.applyHydratedState(merged)
        this.ensureSelectionSafe()
        this.seedSessionMemory()
        this.hydrated = true
        schedulePersist(this)
      } else {
        await this.hydrate(true)
      }
    },
    saveSnapshot (label = 'Manual Save') {
      const entry = {
        id: makeId('bit-snapshot'),
        label: toText(label, 'Manual Save'),
        note: `${this.frameCount} frames / ${this.layerCount} layers / ${this.paintedPixelCount} pixels`,
        createdAt: Date.now(),
        payload: cloneValue(workspacePayloadOf(this)),
      }
      this.snapshots = [entry, ...this.snapshots].slice(0, 8)
      this.setStatus(`Version saved: ${entry.label}`)
      this.logActivity('snapshot', `Save version: ${entry.label}`, entry.note)
      eventBus.emit('apps:bit-canvas:save_snapshot', { snapshotId: entry.id, label: entry.label })
      schedulePersist(this)
      return entry
    },
    restoreSnapshot (snapshotId = '') {
      const id = toText(snapshotId)
      const snapshot = this.snapshots.find(item => item.id === id)
      if (!snapshot?.payload) {
        this.setStatus('Version not found.')
        return false
      }

      const restored = cloneValue(snapshot.payload)
      this.applyHydratedState({
        ...restored,
        activityLog: this.activityLog,
        snapshots: this.snapshots,
      })
      this.ensureSelectionSafe()
      this.setStatus(`Version applied: ${snapshot.label}`)
      this.logActivity('restore', `Apply version: ${snapshot.label}`, snapshot.note)
      schedulePersist(this)
      return true
    },
    setTool (toolId = 'pencil') {
      const next = toText(toolId)
      if (!TOOL_SET.has(next)) {
        return
      }
      if (next === this.activeTool) {
        return
      }

      this.activeTool = next
      this.setStatus(`Tool switched: ${next}`)
      this.logActivity('tool', 'Switch tool', next)
      eventBus.emit('apps:bit-canvas:set_tool', {
        tool: next,
      })
      schedulePersist(this)
    },
    pushUndoState () {
      const layer = this.activeLayer
      if (!layer) {
        return
      }
      this.undoStack.push({
        layerId: this.activeLayerId,
        frameIndex: this.activeFrameIndex,
        grid: cloneValue(layer.grid),
        ts: Date.now(),
      })
      if (this.undoStack.length > this.maxUndoSteps) {
        this.undoStack.shift()
      }
      this.redoStack = []
    },
    undo () {
      if (this.undoStack.length === 0) {
        return false
      }
      const entry = this.undoStack.pop()
      const layer = this.activeLayer
      if (!layer || layer.id !== entry.layerId) {
        return false
      }
      this.redoStack.push({
        layerId: entry.layerId,
        frameIndex: entry.frameIndex,
        grid: cloneValue(layer.grid),
        ts: Date.now(),
      })
      layer.grid = entry.grid
      this.undoCount += 1
      this.setStatus('Undone')
      this.logActivity('undo', 'Undo operation', '')
      eventBus.emit('apps:bit-canvas:undo_action', {})
      schedulePersist(this)
      return true
    },
    redo () {
      if (this.redoStack.length === 0) {
        return false
      }
      const entry = this.redoStack.pop()
      const layer = this.activeLayer
      if (!layer || layer.id !== entry.layerId) {
        return false
      }
      this.undoStack.push({
        layerId: entry.layerId,
        frameIndex: entry.frameIndex,
        grid: cloneValue(layer.grid),
        ts: Date.now(),
      })
      layer.grid = entry.grid
      this.redoCount += 1
      this.setStatus('Redone')
      this.logActivity('redo', 'Redo operation', '')
      eventBus.emit('apps:bit-canvas:redo_action', {})
      schedulePersist(this)
      return true
    },
    getSymmetryCells (x, y) {
      const w = this.canvas.width
      const h = this.canvas.height
      const cells = [{ x, y }]
      if (this.symmetryMode === 'x' || this.symmetryMode === 'both') {
        cells.push({ x: w - 1 - x, y })
      }
      if (this.symmetryMode === 'y' || this.symmetryMode === 'both') {
        cells.push({ x, y: h - 1 - y })
      }
      if (this.symmetryMode === 'both') {
        cells.push({ x: w - 1 - x, y: h - 1 - y })
      }
      return cells
    },
    getBrushCells (x, y) {
      const cells = []
      switch (this.activeBrush) {
        case '1px': {
          cells.push({ x, y })
          break
        }
        case '2px': {
          cells.push({ x, y }, { x: x + 1, y }, { x, y: y + 1 }, { x: x + 1, y: y + 1 })
          break
        }
        case '3px': {
          for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
              cells.push({ x: x + dx, y: y + dy })
            }
          }
          break
        }
        case 'circle': {
          for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
              if (dx * dx + dy * dy <= 2) {
                cells.push({ x: x + dx, y: y + dy })
              }
            }
          }
          break
        }
        case 'diamond': {
          cells.push({ x, y }, { x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 })
          break
        }
      }
      return cells
    },
    applyShapeOnGrid (x1, y1, x2, y2, shapeType) {
      this.pushUndoState()
      const layer = this.activeLayer
      if (!layer || layer.locked) {
        return false
      }
      const color = this.activeColor
      const sx = Math.min(x1, x2)
      const sy = Math.min(y1, y2)
      const ex = Math.max(x1, x2)
      const ey = Math.max(y1, y2)
      let changed = false
      const w = this.canvas.width
      const h = this.canvas.height
      const setCell = (cx, cy) => {
        if (cx < 0 || cy < 0 || cx >= w || cy >= h) {
          return
        }
        const idx = cellIndex(w, h, cx, cy)
        if (idx < 0 || idx >= layer.grid.length) {
          return
        }
        layer.grid[idx] = color
        changed = true
      }
      switch (shapeType) {
        case 'rectangle': {
          for (let cx = sx; cx <= ex; cx++) {
            setCell(cx, sy)
            setCell(cx, ey)
          }
          for (let cy = sy; cy <= ey; cy++) {
            setCell(sx, cy)
            setCell(ex, cy)
          }
          break
        }
        case 'circle': {
          const cx = (sx + ex) / 2
          const cy = (sy + ey) / 2
          const rx = (ex - sx) / 2
          const ry = (ey - sy) / 2
          for (let px = sx; px <= ex; px++) {
            for (let py = sy; py <= ey; py++) {
              const dist = ((px - cx) ** 2 / Math.max(rx ** 2, 0.01)) + ((py - cy) ** 2 / Math.max(ry ** 2, 0.01))
              if (Math.abs(dist - 1) < 0.15) {
                setCell(px, py)
              }
            }
          }
          break
        }
        case 'line': {
          const dx = Math.abs(ex - sx)
          const dy = Math.abs(ey - sy)
          const sxn = sx
          const syn = sy
          const stepX = sx < ex ? 1 : -1
          const stepY = sy < ey ? 1 : -1
          let err = dx - dy
          let cx = sxn
          let cy = syn
          while (true) {
            setCell(cx, cy)
            if (cx === ex && cy === ey) {
              break
            }
            const e2 = 2 * err
            if (e2 > -dy) {
              err -= dy; cx += stepX
            }
            if (e2 < dx) {
              err += dx; cy += stepY
            }
          }
          break
        }
      }
      if (changed) {
        this.drawCount += 1
        this.setStatus(`Drew ${shapeType} shape`)
        this.logActivity('shape', `Draw ${shapeType}`, `(${x1},${y1}) -> (${x2},${y2})`)
        eventBus.emit('apps:bit-canvas:draw_shape', { shape: shapeType, x1, y1, x2, y2 })
        schedulePersist(this)
      }
      return changed
    },
    setSelection (x1, y1, x2, y2) {
      this.selection = {
        x1: Math.min(x1, x2),
        y1: Math.min(y1, y2),
        x2: Math.max(x1, x2),
        y2: Math.max(y1, y2),
      }
      this.setStatus(`Selection: (${this.selection.x1},${this.selection.y1}) -> (${this.selection.x2},${this.selection.y2})`)
      eventBus.emit('apps:bit-canvas:set_selection', this.selection)
    },
    clearSelection () {
      this.selection = null
      this.setStatus('Selection cleared')
      eventBus.emit('apps:bit-canvas:clear_selection', {})
    },
    copySelection () {
      if (!this.selection || !this.activeLayer) {
        return false
      }
      const { x1, y1, x2, y2 } = this.selection
      const w = this.canvas.width
      const selW = x2 - x1 + 1
      const selH = y2 - y1 + 1
      const selGrid = []
      for (let y = y1; y <= y2; y++) {
        for (let x = x1; x <= x2; x++) {
          const idx = cellIndex(w, this.canvas.height, x, y)
          selGrid.push(idx >= 0 ? this.activeLayer.grid[idx] : '')
        }
      }
      this.selectionClipboard = { width: selW, height: selH, grid: selGrid }
      this.setStatus(`Selection copied ${selW}x${selH}`)
      this.logActivity('copy', 'Copy selection', `${selW}x${selH}`)
      eventBus.emit('apps:bit-canvas:copy_selection', { width: selW, height: selH })
      return true
    },
    cutSelection () {
      if (!this.selection || !this.activeLayer || this.activeLayer.locked) {
        return false
      }
      this.copySelection()
      this.pushUndoState()
      const { x1, y1, x2, y2 } = this.selection
      const w = this.canvas.width
      for (let y = y1; y <= y2; y++) {
        for (let x = x1; x <= x2; x++) {
          const idx = cellIndex(w, this.canvas.height, x, y)
          if (idx >= 0) {
            this.activeLayer.grid[idx] = ''
          }
        }
      }
      this.eraseCount += 1
      this.setStatus('Selection cut')
      eventBus.emit('apps:bit-canvas:cut_selection', {})
      return true
    },
    pasteClipboard (tx = 0, ty = 0) {
      if (!this.selectionClipboard || !this.activeLayer || this.activeLayer.locked) {
        return false
      }
      this.pushUndoState()
      const { width, height, grid } = this.selectionClipboard
      const w = this.canvas.width
      let changed = false
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const targetX = tx + x
          const targetY = ty + y
          if (targetX < 0 || targetY < 0 || targetX >= w || targetY >= this.canvas.height) {
            continue
          }
          const srcIdx = y * width + x
          const dstIdx = cellIndex(w, this.canvas.height, targetX, targetY)
          if (dstIdx < 0 || srcIdx >= grid.length) {
            continue
          }
          if (grid[srcIdx]) {
            this.activeLayer.grid[dstIdx] = grid[srcIdx]
            changed = true
          }
        }
      }
      if (changed) {
        this.drawCount += 1
        this.setStatus('Selection pasted')
        this.logActivity('paste', 'Paste selection', `${width}x${height} at (${tx},${ty})`)
        eventBus.emit('apps:bit-canvas:paste_clipboard', { x: tx, y: ty, width, height })
        schedulePersist(this)
      }
      return changed
    },
    moveSelection (dx, dy) {
      if (!this.selection || !this.activeLayer || this.activeLayer.locked) {
        return false
      }
      this.pushUndoState()
      const { x1, y1, x2, y2 } = this.selection
      const w = this.canvas.width
      const h = this.canvas.height
      const selW = x2 - x1 + 1
      const selH = y2 - y1 + 1
      const selGrid = []
      for (let y = y1; y <= y2; y++) {
        for (let x = x1; x <= x2; x++) {
          const idx = cellIndex(w, h, x, y)
          selGrid.push(idx >= 0 ? this.activeLayer.grid[idx] : '')
        }
      }
      for (let y = y1; y <= y2; y++) {
        for (let x = x1; x <= x2; x++) {
          const idx = cellIndex(w, h, x, y)
          if (idx >= 0) {
            this.activeLayer.grid[idx] = ''
          }
        }
      }
      let changed = false
      for (let y = 0; y < selH; y++) {
        for (let x = 0; x < selW; x++) {
          const targetX = x1 + dx + x
          const targetY = y1 + dy + y
          if (targetX < 0 || targetY < 0 || targetX >= w || targetY >= h) {
            continue
          }
          const srcIdx = y * selW + x
          const dstIdx = cellIndex(w, h, targetX, targetY)
          if (dstIdx < 0 || srcIdx >= selGrid.length) {
            continue
          }
          if (selGrid[srcIdx]) {
            this.activeLayer.grid[dstIdx] = selGrid[srcIdx]
            changed = true
          }
        }
      }
      this.selection = {
        x1: Math.max(0, x1 + dx),
        y1: Math.max(0, y1 + dy),
        x2: Math.min(w - 1, x2 + dx),
        y2: Math.min(h - 1, y2 + dy),
      }
      if (changed) {
        this.drawCount += 1
        this.setStatus(`Selection moved (${dx}, ${dy})`)
        eventBus.emit('apps:bit-canvas:move_selection', { dx, dy })
        schedulePersist(this)
      }
      return changed
    },
    replaceColor (fromColor, toColor) {
      if (!this.activeLayer || this.activeLayer.locked) {
        return false
      }
      this.pushUndoState()
      const from = toColorHex(fromColor)
      const to = toColorHex(toColor)
      if (!from || !to) {
        return false
      }
      let count = 0
      for (let i = 0; i < this.activeLayer.grid.length; i++) {
        if (this.activeLayer.grid[i] === from) {
          this.activeLayer.grid[i] = to
          count++
        }
      }
      if (count > 0) {
        this.drawCount += 1
        this.setStatus(`Color replaced: ${from} -> ${to} (${count} pixels)`)
        this.logActivity('color_replace', 'Replace color', `${from} -> ${to}: ${count}px`)
        eventBus.emit('apps:bit-canvas:replace_color', { from, to, count })
        schedulePersist(this)
      }
      return count > 0
    },
    applyFilterBrightness (delta = 0) {
      if (!this.activeLayer || this.activeLayer.locked) {
        return false
      }
      this.pushUndoState()
      const clamp2 = (v, min, max) => Math.max(min, Math.min(max, v))
      let count = 0
      for (let i = 0; i < this.activeLayer.grid.length; i++) {
        const c = this.activeLayer.grid[i]
        if (!c) {
          continue
        }
        const rgb = hexToRgb(c)
        if (!rgb) {
          continue
        }
        const newHex = rgbToHex({
          r: clamp2(rgb.r + delta, 0, 255),
          g: clamp2(rgb.g + delta, 0, 255),
          b: clamp2(rgb.b + delta, 0, 255),
        })
        this.activeLayer.grid[i] = newHex
        count++
      }
      if (count > 0) {
        this.setStatus(`Brightness adjusted: ${delta > 0 ? '+' : ''}${delta} (${count} pixels)`)
        this.logActivity('filter', 'Adjust brightness', `delta=${delta}, ${count}px`)
        eventBus.emit('apps:bit-canvas:apply_filter', { type: 'brightness', delta, count })
        schedulePersist(this)
      }
      return count > 0
    },
    applyFilterGrayscale () {
      if (!this.activeLayer || this.activeLayer.locked) {
        return false
      }
      this.pushUndoState()
      let count = 0
      for (let i = 0; i < this.activeLayer.grid.length; i++) {
        const c = this.activeLayer.grid[i]
        if (!c) {
          continue
        }
        const rgb = hexToRgb(c)
        if (!rgb) {
          continue
        }
        const avg = Math.round(0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b)
        this.activeLayer.grid[i] = rgbToHex({ r: avg, g: avg, b: avg })
        count++
      }
      if (count > 0) {
        this.setStatus(`Grayscale: ${count} pixels`)
        this.logActivity('filter', 'Grayscale', `${count}px`)
        eventBus.emit('apps:bit-canvas:apply_filter', { type: 'grayscale', count })
        schedulePersist(this)
      }
      return count > 0
    },
    applyFilterContrast (factor = 1) {
      if (!this.activeLayer || this.activeLayer.locked) {
        return false
      }
      this.pushUndoState()
      const clamp2 = (v, min, max) => Math.max(min, Math.min(max, v))
      let count = 0
      for (let i = 0; i < this.activeLayer.grid.length; i++) {
        const c = this.activeLayer.grid[i]
        if (!c) {
          continue
        }
        const rgb = hexToRgb(c)
        if (!rgb) {
          continue
        }
        this.activeLayer.grid[i] = rgbToHex({
          r: clamp2(Math.round(((rgb.r / 255 - 0.5) * factor + 0.5) * 255), 0, 255),
          g: clamp2(Math.round(((rgb.g / 255 - 0.5) * factor + 0.5) * 255), 0, 255),
          b: clamp2(Math.round(((rgb.b / 255 - 0.5) * factor + 0.5) * 255), 0, 255),
        })
        count++
      }
      if (count > 0) {
        this.setStatus(`Contrast adjusted: x${factor} (${count} pixels)`)
        this.logActivity('filter', 'Adjust contrast', `factor=${factor}, ${count}px`)
        eventBus.emit('apps:bit-canvas:apply_filter', { type: 'contrast', factor, count })
        schedulePersist(this)
      }
      return count > 0
    },
    setBrush (brushId = '1px') {
      if (!BRUSH_SET.has(brushId)) {
        return
      }
      this.activeBrush = brushId
      this.setStatus(`Brush: ${brushId}`)
      eventBus.emit('apps:bit-canvas:set_brush', { brush: brushId })
    },
    setSymmetry (mode = 'none') {
      if (!SYMMETRY_SET.has(mode)) {
        return
      }
      this.symmetryMode = mode
      this.setStatus(`Symmetry: ${mode === 'none' ? 'OFF' : (mode === 'both' ? 'XY Mirror' : mode.toUpperCase() + ' Mirror')}`)
      this.logActivity('symmetry', 'Symmetry mode', mode)
      eventBus.emit('apps:bit-canvas:set_symmetry', { mode })
    },
    toggleTileMode () {
      this.tileMode = !this.tileMode
      this.setStatus(`Tile mode: ${this.tileMode ? 'ON' : 'OFF'}`)
      this.logActivity('tile', 'Tile mode', this.tileMode ? 'ON' : 'OFF')
      eventBus.emit('apps:bit-canvas:toggle_tile_mode', { enabled: this.tileMode })
    },
    toggleGrid () {
      this.showGrid = !this.showGrid
      this.setStatus(`Grid: ${this.showGrid ? 'Shown' : 'Hidden'}`)
      eventBus.emit('apps:bit-canvas:toggle_grid', { enabled: this.showGrid })
    },
    setSecondaryColor (color = '') {
      const next = toColorHex(color)
      if (!next) {
        return
      }
      this.secondaryColor = next
      this.setStatus(`Secondary color: ${next}`)
      eventBus.emit('apps:bit-canvas:set_secondary_color', { color: next })
    },
    setLayerOpacity (layerId = '', opacity = 100) {
      const id = toText(layerId)
      const val = clamp(opacity, 0, 100)
      if (!id) {
        return false
      }
      for (const frame of this.frames) {
        const layer = frame.layers.find(item => item.id === id)
        if (!layer) {
          continue
        }
        layer.opacity = val
      }
      this.setStatus(`Layer opacity: ${val}%`)
      this.logActivity('layer', 'Modify opacity', `${id} -> ${val}%`)
      eventBus.emit('apps:bit-canvas:set_layer_opacity', { layerId: id, opacity: val })
      schedulePersist(this)
      return true
    },
    addTag (name = '', startFrame = 0, endFrame = 0) {
      const tag = {
        id: makeId('tag'),
        name: toText(name, `Tag ${this.tags.length + 1}`),
        startFrame: clamp(startFrame, 0, this.frames.length - 1),
        endFrame: clamp(endFrame, startFrame, this.frames.length - 1),
        color: ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD'][this.tags.length % 6],
      }
      this.tags.push(tag)
      this.setStatus(`Frame tag: ${tag.name}`)
      this.logActivity('tag', 'Add frame tag', `${tag.name} [${tag.startFrame}-${tag.endFrame}]`)
      eventBus.emit('apps:bit-canvas:add_tag', tag)
      schedulePersist(this)
      return tag
    },
    deleteTag (tagId = '') {
      const id = toText(tagId)
      if (!id) {
        return false
      }
      const idx = this.tags.findIndex(t => t.id === id)
      if (idx === -1) {
        return false
      }
      const removed = this.tags.splice(idx, 1)[0]
      this.setStatus(`Tag deleted: ${removed.name}`)
      eventBus.emit('apps:bit-canvas:delete_tag', { tagId: id })
      return true
    },
    renameTag (tagId = '', newName = '') {
      const id = toText(tagId)
      const name = toText(newName)
      if (!id || !name) {
        return false
      }
      const tag = this.tags.find(t => t.id === id)
      if (!tag) {
        return false
      }
      tag.name = name
      eventBus.emit('apps:bit-canvas:rename_tag', { tagId: id, name })
      return true
    },
    exportAsGIF () {
      if (this.frames.length < 2) {
        this.setStatus('At least 2 frames required for GIF export')
        return false
      }
      this.setStatus('GIF export is simulated - gif.js library required')
      this.logActivity('export', 'GIF export simulation', `${this.frames.length} frames @ ${this.previewFps} FPS`)
      eventBus.emit('apps:bit-canvas:export_gif', {
        frameCount: this.frames.length,
        fps: this.previewFps,
      })
      return true
    },
    setZoom (value = 2) {
      const next = clamp(value, 1, 4)
      if (Number(next) === Number(this.canvas.zoom)) {
        return
      }

      this.canvas.zoom = next
      this.setStatus(`Canvas zoom: ${next.toFixed(1)}x`)
      eventBus.emit('apps:bit-canvas:set_zoom', { zoom: next })
      schedulePersist(this)
    },
    setPreviewFps (value = 8) {
      const next = clamp(value, 4, 16)
      if (Number(next) === Number(this.previewFps)) {
        return
      }

      this.previewFps = next
      this.setStatus(`Preview speed: ${next} FPS`)
      this.logActivity('preview', 'Adjust preview speed', `${next} FPS`)
      eventBus.emit('apps:bit-canvas:set_frame_duration', {
        fps: next,
      })
      schedulePersist(this)
    },
    setExportPreset (preset = 'sprite-strip') {
      const next = toText(preset, 'sprite-strip')
      if (next === this.exportPreset) {
        return
      }

      this.exportPreset = next
      this.setStatus(`Export usage switched: ${next}`)
      this.logActivity('preset', 'Switch export preset', next)
      schedulePersist(this)
    },
    setResolution (size = 24) {
      const nextSize = clamp(size, 8, 64)
      const oldWidth = this.canvas.width
      const oldHeight = this.canvas.height
      if (nextSize === oldWidth && nextSize === oldHeight) {
        return
      }

      for (const frame of this.frames) {
        for (const layer of frame.layers) {
          layer.grid = resizeGrid(layer.grid, oldWidth, oldHeight, nextSize, nextSize)
        }
      }

      this.canvas.width = nextSize
      this.canvas.height = nextSize
      this.setStatus(`Resolution adjusted to ${nextSize} x ${nextSize}`)
      this.logActivity('canvas', 'Adjust canvas resolution', `${nextSize} x ${nextSize}`)
      eventBus.emit('apps:bit-canvas:set_resolution', {
        width: nextSize,
        height: nextSize,
      })
      eventBus.emit('apps:bit-canvas:resize_canvas', {
        width: nextSize,
        height: nextSize,
        oldWidth,
        oldHeight,
      })
      schedulePersist(this)
    },
    setActiveFrame (index = 0) {
      const next = clamp(index, 0, this.frames.length - 1)
      this.activeFrameIndex = next
      this.ensureSelectionSafe()
      this.setStatus(`Current frame: ${this.activeFrame?.name || '--'}`)
      this.logActivity('frame', 'Switch current frame', this.activeFrame?.name || '--')
      eventBus.emit('apps:bit-canvas:set_frame', {
        frameIndex: this.activeFrameIndex,
        frameId: this.activeFrame?.id || '',
      })
      schedulePersist(this)
    },
    setActiveLayer (layerId = '') {
      const id = toText(layerId)
      if (!id) {
        return
      }
      if (!this.layers.some(layer => layer.id === id)) {
        return
      }

      this.activeLayerId = id
      this.setStatus(`Current layer: ${this.activeLayer?.name || '--'}`)
      this.logActivity('layer', 'Switch layer', this.activeLayer?.name || '--')
      eventBus.emit('apps:bit-canvas:set_layer', {
        layerId: id,
      })
      schedulePersist(this)
    },
    toggleOnionSkin () {
      this.onionSkin = !this.onionSkin
      this.setStatus(this.onionSkin ? 'Onion skin preview enabled.' : 'Onion skin preview disabled.')
      this.logActivity('preview', this.onionSkin ? 'Enable onion skin' : 'Disable onion skin', `Current ${this.frameCount} frames`)
      eventBus.emit('apps:bit-canvas:toggle_onion_skin', {
        enabled: this.onionSkin,
      })
      eventBus.emit('apps:bit-canvas:toggle_onion', {
        enabled: this.onionSkin,
      })
      schedulePersist(this)
    },
    selectColor (color = '') {
      const next = toColorHex(color)
      if (!next) {
        return false
      }
      this.activeColor = next
      this.customColor = next
      this.setStatus(`Current color: ${next}`)
      this.logActivity('palette', 'Switch color', next)
      eventBus.emit('apps:bit-canvas:select_color', {
        color: next,
      })
      schedulePersist(this)
      return true
    },
    setCustomColor (colorText = '') {
      const fallback = this.customColor || '#FFFFFF'
      this.customColor = toColorHex(colorText, fallback)
    },
    addCustomColor (rawColor = '') {
      const next = toColorHex(rawColor || this.customColor)
      if (!next) {
        this.setStatus('Invalid color. Please enter #RRGGBB.')
        return false
      }

      if (!this.palette.includes(next)) {
        if (this.palette.length >= 256) {
          this.palette = this.palette.slice(-255)
        }
        this.palette.push(next)
      }

      this.activeColor = next
      this.customColor = next
      this.setStatus(`Added to palette: ${next}`)
      this.logActivity('palette', 'Add to palette', `${next} · Total ${this.palette.length} colors`)
      eventBus.emit('apps:bit-canvas:add_custom_color', {
        color: next,
        paletteCount: this.palette.length,
      })
      schedulePersist(this)
      return true
    },
    addLayer () {
      const frame = this.activeFrame
      if (!frame) {
        return false
      }

      const prototype = createBlankLayer(this.canvas.width, this.canvas.height, this.layerCount)
      const layerId = prototype.id || makeId('layer')
      const layerName = prototype.name || `Layer ${this.layerCount + 1}`

      for (const targetFrame of this.frames) {
        targetFrame.layers.push({
          id: layerId,
          name: layerName,
          visible: true,
          locked: false,
          blendMode: 'normal',
          opacity: 100,
          grid: createEmptyGrid(this.canvas.width, this.canvas.height),
        })
      }

      this.activeLayerId = layerId
      this.addLayerCount += 1
      this.setStatus(`New layer added: ${layerName}`)
      this.logActivity('layer', 'Add layer', layerName)
      eventBus.emit('apps:bit-canvas:add_layer', {
        layerId,
        layerCount: this.layerCount,
      })
      schedulePersist(this)
      return true
    },
    toggleLayerVisibility (layerId = '') {
      const id = toText(layerId)
      if (!id) {
        return false
      }

      const active = this.layers.find(layer => layer.id === id)
      if (!active) {
        return false
      }

      const nextVisible = !active.visible
      for (const frame of this.frames) {
        const layer = frame.layers.find(item => item.id === id)
        if (!layer) {
          continue
        }
        layer.visible = nextVisible
      }

      this.setStatus(`${active.name}: ${nextVisible ? 'Visible' : 'Hidden'}`)
      this.logActivity('layer', `${nextVisible ? 'Show' : 'Hide'} layer`, active.name)
      eventBus.emit('apps:bit-canvas:toggle_layer_visibility', {
        layerId: id,
        visible: nextVisible,
      })
      schedulePersist(this)
      return true
    },
    toggleLayerLock (layerId = '') {
      const id = toText(layerId)
      if (!id) {
        return false
      }

      const active = this.layers.find(layer => layer.id === id)
      if (!active) {
        return false
      }

      const nextLocked = !active.locked
      for (const frame of this.frames) {
        const layer = frame.layers.find(item => item.id === id)
        if (!layer) {
          continue
        }
        layer.locked = nextLocked
      }

      this.setStatus(`${active.name}: ${nextLocked ? 'Locked' : 'Unlocked'}`)
      this.logActivity('layer', `${nextLocked ? 'Lock' : 'Unlock'} layer`, active.name)
      schedulePersist(this)
      return true
    },
    setLayerBlendMode (layerId = '', blendMode = 'normal') {
      const id = toText(layerId)
      const mode = toText(blendMode, 'normal').toLowerCase()
      if (!id || !BLEND_SET.has(mode)) {
        return false
      }

      for (const frame of this.frames) {
        const layer = frame.layers.find(item => item.id === id)
        if (!layer) {
          continue
        }
        layer.blendMode = mode
      }

      this.setStatus(`Layer blend mode: ${mode}`)
      this.logActivity('layer', 'Modify blend mode', `${id} -> ${mode}`)
      eventBus.emit('apps:bit-canvas:set_layer_blend_mode', {
        layerId: id,
        blendMode: mode,
      })
      schedulePersist(this)
      return true
    },
    addFrame () {
      const templates = this.layers.map(layer => ({
        id: layer.id,
        name: layer.name,
        visible: layer.visible,
        locked: layer.locked === true,
        blendMode: layer.blendMode,
        opacity: layer.opacity,
      }))

      const frame = createBlankFrame(this.canvas.width, this.canvas.height, templates, this.frames.length)
      this.frames.push(frame)
      this.addedFrameIds.push(frame.id)
      this.frameMutationCount += 1
      this.activeFrameIndex = this.frames.length - 1
      this.activeLayerId = frame.layers[0]?.id || this.activeLayerId
      this.addFrameCount += 1
      this.setStatus(`New frame added: ${frame.name}`)
      this.logActivity('frame', 'Add frame', frame.name)
      eventBus.emit('apps:bit-canvas:add_frame', {
        frameId: frame.id,
        frameCount: this.frames.length,
      })
      eventBus.emit('apps:bit-canvas:frame_action', {
        frameId: frame.id,
        action: 'add',
        frameCount: this.frames.length,
      })
      schedulePersist(this)
      return true
    },
    duplicateFrame (index = this.activeFrameIndex) {
      const sourceIndex = clamp(index, 0, this.frames.length - 1)
      const source = this.frames[sourceIndex]
      if (!source) {
        return false
      }

      const frame = duplicateFramePayload(source, this.canvas.width, this.canvas.height, this.frames.length)
      this.frames.splice(sourceIndex + 1, 0, frame)
      this.addedFrameIds.push(frame.id)
      this.frameMutationCount += 1
      this.activeFrameIndex = sourceIndex + 1
      this.activeLayerId = frame.layers[0]?.id || this.activeLayerId
      this.addFrameCount += 1
      this.setStatus(`Frame duplicated: ${frame.name}`)
      this.logActivity('frame', 'Duplicate frame', `${source.name} -> ${frame.name}`)
      eventBus.emit('apps:bit-canvas:duplicate_frame', {
        sourceFrameId: source.id,
        frameId: frame.id,
        frameCount: this.frames.length,
      })
      eventBus.emit('apps:bit-canvas:frame_action', {
        frameId: frame.id,
        action: 'duplicate',
        frameCount: this.frames.length,
      })
      schedulePersist(this)
      return true
    },
    deleteFrame (index = this.activeFrameIndex) {
      if (this.frames.length <= 1) {
        this.setStatus('At least 1 frame must remain.')
        return false
      }

      const removeIndex = clamp(index, 0, this.frames.length - 1)
      const removed = this.frames.splice(removeIndex, 1)[0]
      this.frameMutationCount += 1
      this.activeFrameIndex = clamp(this.activeFrameIndex, 0, this.frames.length - 1)
      this.ensureSelectionSafe()

      this.setStatus(`Frame deleted: ${removed?.name || '--'}`)
      this.logActivity('frame', 'Delete frame', removed?.name || '--')
      eventBus.emit('apps:bit-canvas:delete_frame', {
        frameId: removed?.id || '',
        frameCount: this.frames.length,
      })
      schedulePersist(this)
      return true
    },
    resolveCompositeColor (frameIndex = this.activeFrameIndex, x = 0, y = 0) {
      const frame = this.frames[frameIndex]
      if (!frame) {
        return ''
      }

      const index = cellIndex(this.canvas.width, this.canvas.height, x, y)
      if (index < 0) {
        return ''
      }

      let color = ''
      for (const layer of frame.layers) {
        if (!layer.visible) {
          continue
        }
        const top = layer.grid[index]
        if (!top) {
          continue
        }
        color = blendHex(color, top, layer.blendMode || 'normal', (Number(layer.opacity || 100) / 100))
      }

      return color
    },
    beginStroke () {
      this.strokeActive = true
      this.strokeCellKeys = []
    },
    endStroke () {
      if (!this.strokeActive) return 0
      this.strokeActive = false
      const pixelCount = new Set(this.strokeCellKeys || []).size
      this.strokeCellKeys = []
      if (pixelCount <= 0) return 0
      const frameId = this.activeFrame?.id || ''
      this.lastStrokePixelCount = pixelCount
      if (frameId && !this.strokeFrameIds.includes(frameId)) this.strokeFrameIds.push(frameId)
      if (frameId && !this.drawnFrameIds.includes(frameId)) this.drawnFrameIds.push(frameId)
      eventBus.emit('apps:bit-canvas:stroke_complete', {
        frameId,
        pixelCount,
      })
      return pixelCount
    },
    applyToolOnCell (x = 0, y = 0) {
      const frame = this.activeFrame
      const layer = this.activeLayer
      if (!frame || !layer) {
        return false
      }
      if (layer.locked) {
        this.setStatus(`Layer ${layer.name} is locked. Please unlock first.`)
        this.logActivity('warn', 'Locked layer blocks editing', layer.name)
        return false
      }

      const w = this.canvas.width
      const h = this.canvas.height

      if (this.activeTool === 'rectangle' || this.activeTool === 'circle' || this.activeTool === 'line') {
        if (!this.shapePreview) {
          this.shapePreview = { x1: x, y1: y, x2: x, y2: y, tool: this.activeTool }
          return true
        }
        const { x1, y1 } = this.shapePreview
        this.shapePreview = null
        return this.applyShapeOnGrid(x1, y1, x, y, this.activeTool)
      }

      if (this.activeTool === 'move' && this.selection) {
        return this.moveSelection(1, 0)
      }

      if (this.activeTool === 'colorReplace') {
        return this.replaceColor(this.activeColor, this.secondaryColor)
      }

      if (this.activeTool === 'select') {
        if (this.selection) {
          this.selection.x2 = x
          this.selection.y2 = y
          this.setStatus(`Selection: (${this.selection.x1},${this.selection.y1}) -> (${x},${y})`)
        } else {
          this.selection = { x1: x, y1: y, x2: x, y2: y }
          this.setStatus(`Selection start: (${x}, ${y})`)
        }
        eventBus.emit('apps:bit-canvas:mark_selection', { x, y })
        return true
      }

      if (this.activeTool === 'picker') {
        const sampled = this.resolveCompositeColor(this.activeFrameIndex, x, y)
        if (sampled) {
          this.activeColor = sampled
          this.customColor = sampled
          this.pickerCount += 1
          this.setStatus(`Color picked: ${sampled}`)
          this.logActivity('palette', 'Picker picked color', sampled)
          eventBus.emit('apps:bit-canvas:pick_color', {
            color: sampled,
            x,
            y,
          })
          schedulePersist(this)
          return true
        }

        this.setStatus('No color picked by picker.')
        return false
      }

      this.pushUndoState()
      let changed = false

      const applyBrushAtCell = (cx, cy) => {
        if (cx < 0 || cy < 0 || cx >= w || cy >= h) {
          return false
        }
        const idx = cellIndex(w, h, cx, cy)
        if (idx < 0 || idx >= layer.grid.length) {
          return false
        }

        let localChanged = false
        switch (this.activeTool) {
          case 'pencil': {
            if (layer.grid[idx] !== this.activeColor) {
              layer.grid[idx] = this.activeColor
              localChanged = true
            }
            break
          }
          case 'eraser': {
            if (layer.grid[idx]) {
              layer.grid[idx] = ''
              localChanged = true
            }
            break
          }
          case 'fill': {
            if (layer.grid[idx] !== this.activeColor) {
              layer.grid[idx] = this.activeColor
              localChanged = true
            }
            break
          }
        }
        if (localChanged && this.strokeActive) {
          const frameId = frame.id || this.activeFrameIndex
          const key = `${frameId}:${cx},${cy}`
          if (!this.strokeCellKeys.includes(key)) this.strokeCellKeys.push(key)
        }
        return localChanged
      }

      const symmetryCells = this.getSymmetryCells(x, y)
      const uniqueCells = []
      const seen = new Set()
      for (const cell of symmetryCells) {
        const key = `${cell.x},${cell.y}`
        if (!seen.has(key)) {
          seen.add(key)
          uniqueCells.push(cell)
        }
      }

      for (const cell of uniqueCells) {
        const brushCells = this.getBrushCells(cell.x, cell.y)
        for (const bc of brushCells) {
          if (applyBrushAtCell(bc.x, bc.y)) {
            changed = true
          }
        }
      }

      if (!changed) {
        return false
      }

      this.drawCount += 1
      if (this.activeTool === 'fill') {
        this.fillCount += 1
        this.logActivity('paint', 'Fill entire layer with color', `${this.activeColor} / ${layer.name}`)
        eventBus.emit('apps:bit-canvas:fill', {
          x,
          y,
          color: this.activeColor,
        })
      }
      if (this.activeTool === 'eraser') {
        this.eraseCount += 1
        eventBus.emit('apps:bit-canvas:erase', {
          x,
          y,
        })
      }
      this.setStatus(`Applied ${this.activeTool} at (${x}, ${y}).`)
      eventBus.emit('apps:bit-canvas:draw', {
        tool: this.activeTool,
        x,
        y,
        color: this.activeColor,
      })
      eventBus.emit('apps:bit-canvas:pixel_action', {
        tool: this.activeTool,
        x,
        y,
        color: this.activeColor,
      })
      schedulePersist(this, 160)
      return true
    },
    renameFile (name = '') {
      const next = toText(name, this.fileName)
      if (!next || next === this.fileName) {
        return
      }

      this.fileName = next
      this.setStatus(`Filename updated to ${next}`)
      this.logActivity('file', 'Rename file', next)
      eventBus.emit('apps:bit-canvas:rename_file', {
        fileName: next,
      })
      eventBus.emit('apps:bit-canvas:rename_canvas', {
        fileName: next,
      })
      schedulePersist(this)
    },
    deleteSnapshot (snapshotId = '') {
      const id = toText(snapshotId)
      if (!id) {
        return false
      }
      const idx = this.snapshots.findIndex(s => s.id === id)
      if (idx === -1) {
        return false
      }
      const removed = this.snapshots.splice(idx, 1)[0]
      this.setStatus(`Project deleted: ${removed?.label || '--'}`)
      this.logActivity('delete', 'Delete project', removed?.label || '--')
      eventBus.emit('apps:bit-canvas:delete_snapshot', {
        snapshotId: id,
      })
      schedulePersist(this)
      return true
    },
    renameSnapshot (snapshotId = '', newLabel = '') {
      const id = toText(snapshotId)
      const label = toText(newLabel)
      if (!id || !label) {
        return false
      }
      const snapshot = this.snapshots.find(s => s.id === id)
      if (!snapshot) {
        return false
      }
      snapshot.label = label
      this.setStatus(`Project renamed: ${label}`)
      this.logActivity('rename', 'Rename project', label)
      eventBus.emit('apps:bit-canvas:rename_snapshot', {
        snapshotId: id,
        label,
      })
      schedulePersist(this)
      return true
    },
    setExportResult (payload = {}) {
      const next = {
        dataUrl: toText(payload.dataUrl),
        width: clamp(payload.width, 0, 4096),
        height: clamp(payload.height, 0, 4096),
        frameCount: clamp(payload.frameCount, 0, 999),
        scale: clamp(payload.scale, 1, 16),
        fileName: toText(payload.fileName, this.fileName),
      }

      this.lastExport = next
      this.exportCount += 1
      this.setStatus(`SpriteSheet export complete: ${next.width} x ${next.height}`)
      this.logActivity('export', 'Export SpriteSheet', `${this.exportPreset} · ${next.width} x ${next.height}`)
      eventBus.emit('apps:bit-canvas:export_sprite', {
        frameCount: next.frameCount,
        width: next.width,
        height: next.height,
      })
      eventBus.emit('apps:bit-canvas:export_completed', {
        frameCount: next.frameCount,
        width: next.width,
        height: next.height,
        preset: this.exportPreset,
      })
      schedulePersist(this)
    },
  },
})

eventBus.on('controller:collect', ({ app }) => {
  if (app !== 'bit-canvas') {
    return
  }

  const store = useBitCanvasStore()
  eventBus.emit('task:collected', {
    app: 'bit-canvas',
    state: {
      fileName: store.fileName,
      frameCount: store.frameCount,
      layerCount: store.layerCount,
      visibleLayerCount: store.visibleLayerCount,
      activeFrameIndex: store.activeFrameIndex,
      activeLayerId: store.activeLayerId,
      activeTool: store.activeTool,
      activeColor: store.activeColor,
      activeBrush: store.activeBrush,
      symmetryMode: store.symmetryMode,
      tileMode: store.tileMode,
      showGrid: store.showGrid,
      paintedPixelCount: store.paintedPixelCount,
      drawCount: store.drawCount,
      fillCount: store.fillCount,
      eraseCount: store.eraseCount,
      pickerCount: store.pickerCount,
      addLayerCount: store.addLayerCount,
      addFrameCount: store.addFrameCount,
      undoCount: store.undoCount,
      redoCount: store.redoCount,
      undoDepth: store.undoDepth,
      exportCount: store.exportCount,
      exportPreset: store.exportPreset,
      previewFps: store.previewFps,
      snapshotCount: store.snapshotCount,
      activityCount: store.activityLog.length,
      lockedLayerCount: store.lockedLayerCount,
      onionSkin: store.onionSkin,
      resolution: `${store.canvas.width}x${store.canvas.height}`,
      tagCount: store.tagCount,
      canUndo: store.canUndo,
      canRedo: store.canRedo,
      hasActiveSelection: store.hasActiveSelection,
    },
  })
})
