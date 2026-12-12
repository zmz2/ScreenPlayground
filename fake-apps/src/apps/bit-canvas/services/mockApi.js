import { createSessionRng, pickByRng, randomInt } from '@/shared/utils/sessionRandom'

const STORAGE_KEY = 'fakeapps:bit-canvas:v2'
const MAX_PALETTE_SIZE = 256
const MAX_CANVAS_SIZE = 64
const MIN_CANVAS_SIZE = 8
const DEFAULT_WIDTH = 24
const DEFAULT_HEIGHT = 24
const DEFAULT_ZOOM = 2
const BLEND_MODES = new Set(['normal', 'multiply', 'screen'])

const DEFAULT_PALETTE = [
  '#000000', '#121212', '#27303a', '#3d4c59', '#5f6b75', '#7c8893', '#a4afbb', '#d7dbe0',
  '#ffffff', '#0ac2ff', '#56e6b6', '#72ff4f', '#fff066', '#ffbf46', '#ff7a59', '#ff4d6d',
  '#ff7de9', '#b38bff', '#6d5cff', '#8a4f2d', '#a66a3f', '#c68f59', '#f4d19c', '#c4f1ff',
]

function sleep (ms = 80) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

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

function deepClone (value) {
  if (typeof structuredClone !== 'function') {
    return value
  }

  try {
    return structuredClone(value)
  } catch {
    return value
  }
}

function makeId (prefix = 'id') {
  const rand = randomInt(0, 0xFF_FF_FF, sessionRng).toString(16).padStart(6, '0')
  return `${prefix}-${Date.now()}-${rand}`
}

function createEmptyGrid (width, height, fill = '') {
  return Array.from({ length: width * height }, () => fill)
}

function setGridPixel (grid, width, height, x, y, color = '') {
  if (!Array.isArray(grid)) {
    return
  }
  if (x < 0 || y < 0 || x >= width || y >= height) {
    return
  }
  const index = y * width + x
  grid[index] = color
}

function heroPoints (offsetX = 0, offsetY = 0) {
  const outline = []
  const fill = []
  const shadow = []

  for (let x = 8; x <= 15; x += 1) {
    outline.push([x + offsetX, 6 + offsetY], [x + offsetX, 17 + offsetY])
  }
  for (let y = 7; y <= 16; y += 1) {
    outline.push([8 + offsetX, y + offsetY], [15 + offsetX, y + offsetY])
  }

  for (let y = 8; y <= 15; y += 1) {
    for (let x = 9; x <= 14; x += 1) {
      fill.push([x + offsetX, y + offsetY])
    }
  }

  shadow.push(
    [10 + offsetX, 10 + offsetY],
    [11 + offsetX, 10 + offsetY],
    [12 + offsetX, 10 + offsetY],
    [10 + offsetX, 11 + offsetY],
    [12 + offsetX, 11 + offsetY],
    [10 + offsetX, 12 + offsetY],
    [11 + offsetX, 12 + offsetY],
    [12 + offsetX, 12 + offsetY],
  )

  return { outline, fill, shadow }
}

function drawPoints (grid, width, height, points = [], color = '') {
  for (const [x, y] of points) {
    setGridPixel(grid, width, height, x, y, color)
  }
}

function buildSeedFrames (width = DEFAULT_WIDTH, height = DEFAULT_HEIGHT, options = {}) {
  const outlineColor = options.outlineColor || '#72FF4F'
  const fillColor = options.fillColor || '#0AC2FF'
  const shadowColor = options.shadowColor || '#FF7DE9'
  const offsetAX = Number(options.offsetAX || 0)
  const offsetBX = Number(options.offsetBX ?? 1)
  const offsetAY = Number(options.offsetAY || 0)
  const offsetBY = Number(options.offsetBY || 0)
  const frameAOutline = createEmptyGrid(width, height)
  const frameAFill = createEmptyGrid(width, height)
  const frameAShadow = createEmptyGrid(width, height)

  const frameBOutline = createEmptyGrid(width, height)
  const frameBFill = createEmptyGrid(width, height)
  const frameBShadow = createEmptyGrid(width, height)

  const a = heroPoints(offsetAX, offsetAY)
  const b = heroPoints(offsetBX, offsetBY)

  drawPoints(frameAOutline, width, height, a.outline, outlineColor)
  drawPoints(frameAFill, width, height, a.fill, fillColor)
  drawPoints(frameAShadow, width, height, a.shadow, shadowColor)

  drawPoints(frameBOutline, width, height, b.outline, outlineColor)
  drawPoints(frameBFill, width, height, b.fill, fillColor)
  drawPoints(frameBShadow, width, height, b.shadow, shadowColor)

  return [
    {
      id: 'frame-1',
      name: 'F1',
      duration: 120,
      layers: [
        {
          id: 'layer-outline',
          name: 'Outline',
          visible: true,
          blendMode: 'normal',
          opacity: 100,
          grid: frameAOutline,
        },
        {
          id: 'layer-fill',
          name: 'Fill',
          visible: true,
          blendMode: 'normal',
          opacity: 100,
          grid: frameAFill,
        },
        {
          id: 'layer-shadow',
          name: 'Shadow',
          visible: true,
          blendMode: 'screen',
          opacity: 85,
          grid: frameAShadow,
        },
      ],
    },
    {
      id: 'frame-2',
      name: 'F2',
      duration: 120,
      layers: [
        {
          id: 'layer-outline',
          name: 'Outline',
          visible: true,
          blendMode: 'normal',
          opacity: 100,
          grid: frameBOutline,
        },
        {
          id: 'layer-fill',
          name: 'Fill',
          visible: true,
          blendMode: 'normal',
          opacity: 100,
          grid: frameBFill,
        },
        {
          id: 'layer-shadow',
          name: 'Shadow',
          visible: true,
          blendMode: 'screen',
          opacity: 85,
          grid: frameBShadow,
        },
      ],
    },
  ]
}

const seedState = {
  fileName: 'hero_idle_01',
  canvas: {
    width: DEFAULT_WIDTH,
    height: DEFAULT_HEIGHT,
    zoom: DEFAULT_ZOOM,
  },
  palette: DEFAULT_PALETTE,
  activeColor: '#72FF4F',
  customColor: '#FF9F1C',
  activeTool: 'pencil',
  onionSkin: true,
  activeFrameIndex: 0,
  activeLayerId: 'layer-outline',
  statusText: 'Pixel canvas ready.',
  exportCount: 0,
  drawCount: 0,
  fillCount: 0,
  eraseCount: 0,
  pickerCount: 0,
  addLayerCount: 0,
  addFrameCount: 0,
  exportPreset: 'sprite-strip',
  previewFps: 8,
  activityLog: [],
  snapshots: [],
  frames: buildSeedFrames(),
  lastExport: {
    dataUrl: '',
    width: 0,
    height: 0,
    frameCount: 0,
    scale: 1,
    fileName: '',
  },
}

const FILE_NAME_POOL = ['hero_idle_01', 'forest_guardian', 'mecha_scout', 'pixel_orbiter']
const OUTLINE_COLOR_POOL = ['#72FF4F', '#FFF066', '#FF7A59', '#B38BFF']
const FILL_COLOR_POOL = ['#0AC2FF', '#56E6B6', '#FF4D6D', '#C4F1FF']
const SHADOW_COLOR_POOL = ['#FF7DE9', '#6D5CFF', '#27303A', '#FFBF46']
const CANVAS_SIZE_POOL = [24, 32, 40]
const EXPORT_PRESET_POOL = ['sprite-strip', 'battle-loop', 'npc-sheet']
const sessionRng = createSessionRng()
let cachedInitialState = null

function buildInitialState () {
  const width = pickByRng(CANVAS_SIZE_POOL, sessionRng) || DEFAULT_WIDTH
  const height = width
  const zoom = pickByRng([2, 2, 3], sessionRng) || DEFAULT_ZOOM
  const outlineColor = pickByRng(OUTLINE_COLOR_POOL, sessionRng) || '#72FF4F'
  const fillColor = pickByRng(FILL_COLOR_POOL, sessionRng) || '#0AC2FF'
  const shadowColor = pickByRng(SHADOW_COLOR_POOL, sessionRng) || '#FF7DE9'
  const frames = buildSeedFrames(width, height, {
    outlineColor,
    fillColor,
    shadowColor,
    offsetAX: randomInt(0, 1, sessionRng),
    offsetBX: randomInt(1, 2, sessionRng),
    offsetAY: randomInt(0, 1, sessionRng),
    offsetBY: randomInt(0, 1, sessionRng),
  })

  return {
    ...deepClone(seedState),
    fileName: `${pickByRng(FILE_NAME_POOL, sessionRng) || seedState.fileName}_${randomInt(1, 7, sessionRng)}`,
    canvas: {
      width,
      height,
      zoom,
    },
    activeColor: outlineColor,
    customColor: fillColor,
    onionSkin: randomInt(0, 1, sessionRng) === 1,
    activeFrameIndex: randomInt(0, 1, sessionRng),
    activeLayerId: 'layer-outline',
    statusText: pickByRng([
      'Pixel canvas loaded forest patrol draft.',
      'Pixel canvas loaded frames to repair.',
      'Pixel canvas switched to session draft.',
    ], sessionRng) || seedState.statusText,
    exportPreset: pickByRng(EXPORT_PRESET_POOL, sessionRng) || seedState.exportPreset,
    previewFps: pickByRng([6, 8, 10, 12], sessionRng) || seedState.previewFps,
    frames,
  }
}

function getInitialState () {
  if (!cachedInitialState) {
    cachedInitialState = buildInitialState()
  }
  return deepClone(cachedInitialState)
}

function normalizePalette (inputPalette = []) {
  const fromInput = Array.isArray(inputPalette) ? inputPalette : []
  const merged = [...fromInput, ...DEFAULT_PALETTE]
  const deduped = []

  for (const raw of merged) {
    const color = toColorHex(raw)
    if (!color) {
      continue
    }
    if (!deduped.includes(color)) {
      deduped.push(color)
    }
    if (deduped.length >= MAX_PALETTE_SIZE) {
      break
    }
  }

  return deduped.length > 0 ? deduped : [...DEFAULT_PALETTE]
}

function normalizeGrid (inputGrid, width, height) {
  const expectedSize = width * height
  const next = Array.isArray(inputGrid) ? [...inputGrid] : []

  if (next.length > expectedSize) {
    next.length = expectedSize
  }

  while (next.length < expectedSize) {
    next.push('')
  }

  return next.map(color => toColorHex(color, ''))
}

function normalizeLayer (input = {}, width, height, index = 0, fallback = null) {
  const fallbackId = fallback?.id || `layer-${index + 1}`
  return {
    id: toText(input.id, fallbackId),
    name: toText(input.name, fallback?.name || `Layer ${index + 1}`),
    visible: input.visible !== false,
    locked: input.locked === true || fallback?.locked === true,
    blendMode: BLEND_MODES.has(String(input.blendMode || '').toLowerCase())
      ? String(input.blendMode).toLowerCase()
      : (fallback?.blendMode || 'normal'),
    opacity: clamp(input.opacity ?? fallback?.opacity ?? 100, 0, 100),
    grid: normalizeGrid(input.grid, width, height),
  }
}

function normalizeActivityEntry (input = {}, index = 0) {
  const createdAt = Number(input.createdAt || Date.now())
  return {
    id: toText(input.id, `bit-log-${index + 1}`),
    type: toText(input.type, 'note'),
    title: toText(input.title, 'Activity Log'),
    detail: toText(input.detail, 'Waiting for next edit action.'),
    createdAt: Number.isFinite(createdAt) ? createdAt : Date.now(),
  }
}

function normalizeSnapshot (input = {}, index = 0) {
  const createdAt = Number(input.createdAt || Date.now())
  return {
    id: toText(input.id, `bit-snapshot-${index + 1}`),
    label: toText(input.label, `Version ${index + 1}`),
    note: toText(input.note, 'No notes recorded'),
    createdAt: Number.isFinite(createdAt) ? createdAt : Date.now(),
    payload: deepClone(input.payload || null),
  }
}

function normalizeFrame (input = {}, width, height, index = 0, templateLayers = []) {
  const rawLayers = Array.isArray(input.layers) ? input.layers : []
  let layers
  if (rawLayers.length > 0) {
    // Use input layers directly (normalized) - preserves custom layer ids (e.g. 'layer-base')
    // provided by task seedState, instead of forcing the default template layer structure.
    layers = rawLayers.map((layer, layerIndex) => normalizeLayer(layer, width, height, layerIndex))
  } else {
    // Fall back to template layers when input has no layers defined
    layers = templateLayers.map((template, layerIndex) => {
      return normalizeLayer(template, width, height, layerIndex, template)
    })
  }

  if (layers.length === 0) {
    layers.push(normalizeLayer({}, width, height, 0))
  }

  return {
    id: toText(input.id, `frame-${index + 1}`),
    name: toText(input.name, `F${index + 1}`),
    duration: clamp(input.duration ?? 120, 40, 600),
    layers,
  }
}

// eslint-disable-next-line complexity
function normalizeState (input = {}) {
  const width = clamp(input?.canvas?.width ?? seedState.canvas.width, MIN_CANVAS_SIZE, MAX_CANVAS_SIZE)
  const height = clamp(input?.canvas?.height ?? seedState.canvas.height, MIN_CANVAS_SIZE, MAX_CANVAS_SIZE)
  const zoom = clamp(input?.canvas?.zoom ?? seedState.canvas.zoom, 1, 4)

  const palette = normalizePalette(input.palette)
  const baseFrames = Array.isArray(seedState.frames) ? deepClone(seedState.frames) : buildSeedFrames(width, height)
  const templateLayers = (baseFrames[0]?.layers || []).map((layer, index) => normalizeLayer(layer, width, height, index))

  const rawFrames = Array.isArray(input.frames) && input.frames.length > 0
    ? input.frames
    : baseFrames

  const frames = rawFrames.map((frame, index) => normalizeFrame(frame, width, height, index, templateLayers))
  if (frames.length === 0) {
    frames.push(normalizeFrame({}, width, height, 0, templateLayers))
  }

  const activeFrameIndex = clamp(input.activeFrameIndex ?? 0, 0, frames.length - 1)
  const activeFrame = frames[activeFrameIndex] || frames[0]
  const activeLayerId = toText(input.activeLayerId, activeFrame.layers[0]?.id || '')
  const activeLayerExists = activeFrame.layers.some(layer => layer.id === activeLayerId)

  return {
    fileName: toText(input.fileName, seedState.fileName),
    canvas: {
      width,
      height,
      zoom,
    },
    palette,
    activeColor: toColorHex(input.activeColor, palette[0] || '#72FF4F'),
    customColor: toColorHex(input.customColor, '#FF9F1C'),
    activeTool: toText(input.activeTool, 'pencil'),
    onionSkin: input.onionSkin !== false,
    activeFrameIndex,
    activeLayerId: activeLayerExists ? activeLayerId : (activeFrame.layers[0]?.id || ''),
    statusText: toText(input.statusText, 'Pixel canvas ready.'),
    exportCount: clamp(input.exportCount ?? 0, 0, 99_999),
    drawCount: clamp(input.drawCount ?? 0, 0, 999_999),
    fillCount: clamp(input.fillCount ?? 0, 0, 999_999),
    eraseCount: clamp(input.eraseCount ?? 0, 0, 999_999),
    pickerCount: clamp(input.pickerCount ?? 0, 0, 999_999),
    addLayerCount: clamp(input.addLayerCount ?? 0, 0, 999_999),
    addFrameCount: clamp(input.addFrameCount ?? 0, 0, 999_999),
    exportPreset: toText(input.exportPreset, seedState.exportPreset),
    previewFps: clamp(input.previewFps ?? seedState.previewFps, 4, 16),
    activityLog: Array.isArray(input.activityLog)
      ? input.activityLog.slice(0, 24).map((entry, index) => normalizeActivityEntry(entry, index))
      : [],
    snapshots: Array.isArray(input.snapshots)
      ? input.snapshots.slice(0, 8).map((entry, index) => normalizeSnapshot(entry, index))
      : [],
    frames,
    lastExport: {
      dataUrl: toText(input?.lastExport?.dataUrl),
      width: clamp(input?.lastExport?.width ?? 0, 0, MAX_CANVAS_SIZE * 16),
      height: clamp(input?.lastExport?.height ?? 0, 0, MAX_CANVAS_SIZE * 16),
      frameCount: clamp(input?.lastExport?.frameCount ?? 0, 0, 512),
      scale: clamp(input?.lastExport?.scale ?? 1, 1, 16),
      fileName: toText(input?.lastExport?.fileName),
    },
  }
}

function safeStorage () {
  try {
    if (typeof localStorage === 'undefined') {
      return null
    }
    return localStorage
  } catch {
    return null
  }
}

export async function fetchBitCanvasState () {
  await sleep(90)
  const storage = safeStorage()
  if (!storage) {
    return deepClone(normalizeState(getInitialState()))
  }

  const raw = storage.getItem(STORAGE_KEY)
  if (!raw) {
    const initial = normalizeState(getInitialState())
    storage.setItem(STORAGE_KEY, JSON.stringify(initial))
    return deepClone(initial)
  }

  try {
    const parsed = JSON.parse(raw)
    return deepClone(normalizeState(parsed))
  } catch {
    const fallback = normalizeState(getInitialState())
    storage.setItem(STORAGE_KEY, JSON.stringify(fallback))
    return deepClone(fallback)
  }
}

export async function persistBitCanvasState (payload = seedState) {
  await sleep(55)
  const next = normalizeState(payload)
  const storage = safeStorage()
  if (storage) {
    storage.setItem(STORAGE_KEY, JSON.stringify(next))
  }
  return deepClone(next)
}

export function createBlankLayer (width, height, index = 0) {
  const safeWidth = clamp(width, MIN_CANVAS_SIZE, MAX_CANVAS_SIZE)
  const safeHeight = clamp(height, MIN_CANVAS_SIZE, MAX_CANVAS_SIZE)
  return {
    id: makeId('layer'),
    name: `Layer ${index + 1}`,
    visible: true,
    locked: false,
    blendMode: 'normal',
    opacity: 100,
    grid: createEmptyGrid(safeWidth, safeHeight),
  }
}

export function duplicateLayer (input = {}, width = DEFAULT_WIDTH, height = DEFAULT_HEIGHT) {
  const copied = normalizeLayer(input, width, height)
  return {
    ...copied,
    id: makeId('layer'),
    name: `${copied.name} Copy`,
    locked: copied.locked === true,
  }
}

export function createBlankFrame (width, height, layerTemplates = [], frameIndex = 0) {
  const safeWidth = clamp(width, MIN_CANVAS_SIZE, MAX_CANVAS_SIZE)
  const safeHeight = clamp(height, MIN_CANVAS_SIZE, MAX_CANVAS_SIZE)

  const layers = layerTemplates.length > 0
    ? layerTemplates.map((layer, layerIndex) => {
        const normalized = normalizeLayer(layer, safeWidth, safeHeight, layerIndex)
        return {
          ...normalized,
          grid: createEmptyGrid(safeWidth, safeHeight),
        }
      })
    : [createBlankLayer(safeWidth, safeHeight, 0)]

  return {
    id: makeId('frame'),
    name: `F${frameIndex + 1}`,
    duration: 120,
    layers,
  }
}

export function duplicateFrame (input = {}, width = DEFAULT_WIDTH, height = DEFAULT_HEIGHT, index = 0) {
  const normalized = normalizeFrame(input, width, height, index)
  return {
    ...normalized,
    id: makeId('frame'),
    name: `${normalized.name} Copy`,
    layers: normalized.layers.map((layer, layerIndex) => ({
      ...normalizeLayer(layer, width, height, layerIndex),
      id: layer.id,
      grid: [...layer.grid],
    })),
  }
}

export function resizeGrid (grid = [], oldWidth = DEFAULT_WIDTH, oldHeight = DEFAULT_HEIGHT, newWidth = DEFAULT_WIDTH, newHeight = DEFAULT_HEIGHT) {
  const source = normalizeGrid(grid, oldWidth, oldHeight)
  const next = createEmptyGrid(newWidth, newHeight)

  const limitX = Math.min(oldWidth, newWidth)
  const limitY = Math.min(oldHeight, newHeight)

  for (let y = 0; y < limitY; y += 1) {
    for (let x = 0; x < limitX; x += 1) {
      next[y * newWidth + x] = source[y * oldWidth + x]
    }
  }

  return next
}
