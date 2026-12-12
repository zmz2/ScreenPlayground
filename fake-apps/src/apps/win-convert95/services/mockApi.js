import { apiGet, apiPost } from '@/shared/api/http'
import { createSessionRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const API_ROOT = '/win-convert95'
const LOCAL_HISTORY_KEY = 'win-convert95-local-history-v1'
const MAX_LOCAL_HISTORY = 300
const REMOTE_SYNC_ENABLED = String(import.meta.env.VITE_WIN_CONVERT95_REMOTE_SYNC || '').toLowerCase() === 'true'

const LINEAR_CATEGORIES = [
  {
    id: 'length',
    name: 'Length',
    units: [
      { id: 'm', name: 'Meter', factor: 1 },
      { id: 'km', name: 'Kilometer', factor: 1000 },
      { id: 'cm', name: 'Centimeter', factor: 0.01 },
      { id: 'mm', name: 'Millimeter', factor: 0.001 },
      { id: 'ft', name: 'Foot', factor: 0.3048 },
      { id: 'in', name: 'Inch', factor: 0.0254 },
      { id: 'yd', name: 'Yard', factor: 0.9144 },
      { id: 'mi', name: 'Mile', factor: 1609.344 },
    ],
  },
  {
    id: 'mass',
    name: 'Mass',
    units: [
      { id: 'kg', name: 'Kilogram', factor: 1 },
      { id: 'g', name: 'Gram', factor: 0.001 },
      { id: 'mg', name: 'Milligram', factor: 0.000_001 },
      { id: 'lb', name: 'Pound', factor: 0.453_592_37 },
      { id: 'oz', name: 'Ounce', factor: 0.028_349_523_125 },
      { id: 't', name: 'Ton', factor: 1000 },
    ],
  },
  {
    id: 'volume',
    name: 'Volume',
    units: [
      { id: 'l', name: 'Liter', factor: 1 },
      { id: 'ml', name: 'Milliliter', factor: 0.001 },
      { id: 'm3', name: 'Cubic Meter', factor: 1000 },
      { id: 'gal_us', name: 'US Gallon', factor: 3.785_411_784 },
      { id: 'qt_us', name: 'US Quart', factor: 0.946_352_946 },
      { id: 'pt_us', name: 'US Pint', factor: 0.473_176_473 },
    ],
  },
  {
    id: 'area',
    name: 'Area',
    units: [
      { id: 'm2', name: 'Square Meter', factor: 1 },
      { id: 'km2', name: 'Square Kilometer', factor: 1_000_000 },
      { id: 'cm2', name: 'Square Centimeter', factor: 0.0001 },
      { id: 'ha', name: 'Hectare', factor: 10_000 },
      { id: 'acre', name: 'Acre', factor: 4046.856_422_4 },
      { id: 'ft2', name: 'Square Foot', factor: 0.092_903_04 },
    ],
  },
  {
    id: 'speed',
    name: 'Speed',
    units: [
      { id: 'mps', name: 'Meter/Second', factor: 1 },
      { id: 'kmh', name: 'Kilometer/Hour', factor: 0.277_777_777_777_8 },
      { id: 'mph', name: 'Mile/Hour', factor: 0.447_04 },
      { id: 'knot', name: 'Knot', factor: 0.514_444_444_444_4 },
      { id: 'fps', name: 'Foot/Second', factor: 0.3048 },
    ],
  },
  {
    id: 'pressure',
    name: 'Pressure',
    units: [
      { id: 'pa', name: 'Pascal', factor: 1 },
      { id: 'kpa', name: 'Kilopascal', factor: 1000 },
      { id: 'bar', name: 'Bar', factor: 100_000 },
      { id: 'psi', name: 'psi/sq in', factor: 6894.757_293_168 },
      { id: 'atm', name: 'Atmosphere', factor: 101_325 },
      { id: 'mpa', name: 'Megapascal', factor: 1_000_000 },
    ],
  },
  {
    id: 'energy',
    name: 'Energy',
    units: [
      { id: 'j', name: 'Joule', factor: 1 },
      { id: 'kj', name: 'Kilojoule', factor: 1000 },
      { id: 'cal', name: 'Calorie', factor: 4.184 },
      { id: 'kcal', name: 'Kilocalorie', factor: 4184 },
      { id: 'wh', name: 'Wh', factor: 3600 },
      { id: 'kwh', name: 'Kilowatt-hour', factor: 3_600_000 },
      { id: 'btu', name: 'BTU', factor: 1055.055_852_62 },
    ],
  },
  {
    id: 'power',
    name: 'Power',
    units: [
      { id: 'w', name: 'Watt', factor: 1 },
      { id: 'kw', name: 'Kilowatt', factor: 1000 },
      { id: 'mw', name: 'Megawatt', factor: 1_000_000 },
      { id: 'hp', name: 'Horsepower', factor: 745.699_871_582_270_2 },
    ],
  },
  {
    id: 'time',
    name: 'Time',
    units: [
      { id: 's', name: 'Second', factor: 1 },
      { id: 'min', name: 'Minute', factor: 60 },
      { id: 'h', name: 'Hour', factor: 3600 },
      { id: 'day', name: 'Day', factor: 86_400 },
      { id: 'ms', name: 'Millisecond', factor: 0.001 },
    ],
  },
  {
    id: 'data',
    name: 'Data Storage',
    units: [
      { id: 'b', name: 'Byte', factor: 1 },
      { id: 'kb', name: 'KB', factor: 1000 },
      { id: 'mb', name: 'MB', factor: 1_000_000 },
      { id: 'gb', name: 'GB', factor: 1_000_000_000 },
      { id: 'tb', name: 'TB', factor: 1_000_000_000_000 },
      { id: 'kib', name: 'KiB', factor: 1024 },
      { id: 'mib', name: 'MiB', factor: 1_048_576 },
      { id: 'gib', name: 'GiB', factor: 1_073_741_824 },
    ],
  },
  {
    id: 'angle',
    name: 'Angle',
    units: [
      { id: 'rad', name: 'Radian', factor: 1 },
      { id: 'deg', name: 'Degree', factor: Math.PI / 180 },
      { id: 'grad', name: 'Gradian', factor: Math.PI / 200 },
      { id: 'arcmin', name: 'Arc Minute', factor: Math.PI / 10_800 },
      { id: 'arcsec', name: 'Arc Second', factor: Math.PI / 648_000 },
    ],
  },
  {
    id: 'force',
    name: 'Force',
    units: [
      { id: 'n', name: 'Newton', factor: 1 },
      { id: 'kn', name: 'Kilonewton', factor: 1000 },
      { id: 'lbf', name: 'psi', factor: 4.448_221_615_260_5 },
      { id: 'dyn', name: 'Dyne', factor: 0.000_01 },
      { id: 'kgf', name: 'KilogramForce', factor: 9.806_65 },
    ],
  },
]

const CATALOG = [
  ...LINEAR_CATEGORIES.map(category => ({ ...category, mode: 'linear' })),
  {
    id: 'temperature',
    name: 'Temperature',
    mode: 'temperature',
    units: [
      { id: 'c', name: 'Celsius' },
      { id: 'f', name: 'Fahrenheit' },
      { id: 'k', name: 'Kelvin' },
    ],
  },
]

const CATEGORY_MAP = new Map(CATALOG.map(item => [item.id, item]))
let sessionRng = createSessionRng()
let cachedSeedHistory = null

export function resetWinConvert95MockSession () {
  sessionRng = createSessionRng()
  cachedSeedHistory = null
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.removeItem(LOCAL_HISTORY_KEY)
  }
}

function safeClone (value) {
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value)
    } catch {
      // ignore clone error and fallback to JSON clone
    }
  }

  try {
    return JSON.parse(JSON.stringify(value))
  } catch {
    return value
  }
}

function trimDecimal (text) {
  if (!String(text).includes('.')) {
    return String(text)
  }
  return String(text).replace(/\.?0+$/, '')
}

export function formatOutput (value) {
  const num = Number(value || 0)
  if (!Number.isFinite(num)) {
    return 'NaN'
  }
  if (num === 0) {
    return '0'
  }

  const abs = Math.abs(num)
  if (abs >= 1e9 || abs < 1e-6) {
    const exp = num.toExponential(6)
    const [mantissa, exponent] = exp.split('e')
    return `${trimDecimal(mantissa)}e${exponent}`
  }

  return trimDecimal(num.toFixed(6))
}

function parseNumeric (value) {
  const num = Number(value)
  if (!Number.isFinite(num)) {
    return null
  }
  return num
}

function findUnit (category, unitId) {
  return category.units.find(item => item.id === unitId) || null
}

function toCelsius (unitId, value) {
  if (unitId === 'c') {
    return value
  }
  if (unitId === 'f') {
    return (value - 32) * (5 / 9)
  }
  if (unitId === 'k') {
    return value - 273.15
  }
  return Number.NaN
}

function fromCelsius (unitId, value) {
  if (unitId === 'c') {
    return value
  }
  if (unitId === 'f') {
    return (value * 9) / 5 + 32
  }
  if (unitId === 'k') {
    return value + 273.15
  }
  return Number.NaN
}

function computeConversion ({ categoryId, fromUnitId, toUnitId, inputValue }) {
  const category = CATEGORY_MAP.get(String(categoryId || '').trim())
  if (!category) {
    throw new Error('Invalid conversion category.')
  }

  const from = findUnit(category, fromUnitId)
  const to = findUnit(category, toUnitId)
  if (!from || !to) {
    throw new Error('Invalid unit.')
  }

  const numericInput = parseNumeric(inputValue)
  if (numericInput == null) {
    throw new Error('Input value must be a number.')
  }

  let outputValue = Number.NaN
  if (category.mode === 'temperature') {
    const celsius = toCelsius(from.id, numericInput)
    outputValue = fromCelsius(to.id, celsius)
  } else {
    const base = numericInput * Number(from.factor || 0)
    outputValue = base / Number(to.factor || 1)
  }

  if (!Number.isFinite(outputValue)) {
    throw new TypeError('Conversion failed. Please check input.')
  }

  return {
    category,
    from,
    to,
    inputValue: numericInput,
    outputValue,
    outputText: formatOutput(outputValue),
  }
}

export function previewConversion (payload = {}) {
  const result = computeConversion(payload)
  return {
    outputValue: result.outputValue,
    outputText: result.outputText,
    precisionMode: 'auto_scientific',
  }
}

function readLocalHistory () {
  if (typeof window === 'undefined' || !window.localStorage) {
    return []
  }

  const raw = window.localStorage.getItem(LOCAL_HISTORY_KEY)
  if (!raw) {
    return []
  }

  try {
    const rows = JSON.parse(raw)
    return Array.isArray(rows) ? rows : []
  } catch {
    return []
  }
}

function writeLocalHistory (items = []) {
  if (typeof window === 'undefined' || !window.localStorage) {
    return
  }
  window.localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(items))
}

export function replaceLocalHistory (items = []) {
  const normalized = Array.isArray(items)
    ? items.map(item => normalizeHistoryItem(item, item?.source || 'local_restore'))
    : []
  const next = normalized.slice(0, MAX_LOCAL_HISTORY)
  writeLocalHistory(next)
  return next
}

function toIso (value) {
  if (value instanceof Date) {
    return value.toISOString()
  }
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toISOString()
  }
  return parsed.toISOString()
}

function normalizeHistoryItem (item = {}, source = 'mysql') {
  return {
    id: item.id || `local_${Date.now()}_${sessionRng().toString(16).padStart(6, '0')}`,
    categoryId: String(item.categoryId || ''),
    fromUnitId: String(item.fromUnitId || ''),
    toUnitId: String(item.toUnitId || ''),
    inputValue: Number(item.inputValue || 0),
    outputValue: Number(item.outputValue || 0),
    outputText: String(item.outputText || ''),
    createdAt: toIso(item.createdAt),
    source,
  }
}

function appendLocalHistory (item) {
  const nextItem = normalizeHistoryItem(item, item?.source || 'local_fallback')
  const current = readLocalHistory()
  const next = [nextItem, ...current].slice(0, MAX_LOCAL_HISTORY)
  writeLocalHistory(next)
  return nextItem
}

function buildSeedHistory () {
  const pairs = [
    { categoryId: 'length', fromUnitId: 'km', toUnitId: 'mi' },
    { categoryId: 'mass', fromUnitId: 'kg', toUnitId: 'lb' },
    { categoryId: 'volume', fromUnitId: 'l', toUnitId: 'gal_us' },
    { categoryId: 'speed', fromUnitId: 'kmh', toUnitId: 'mph' },
    { categoryId: 'temperature', fromUnitId: 'c', toUnitId: 'f' },
    { categoryId: 'data', fromUnitId: 'gb', toUnitId: 'gib' },
  ]
  return shuffleByRng(pairs, sessionRng).slice(0, randomInt(3, 5, sessionRng)).map((pair, index) => {
    const result = computeConversion({
      ...pair,
      inputValue: randomInt(2, 480, sessionRng),
    })
    return normalizeHistoryItem({
      categoryId: pair.categoryId,
      fromUnitId: pair.fromUnitId,
      toUnitId: pair.toUnitId,
      inputValue: result.inputValue,
      outputValue: result.outputValue,
      outputText: result.outputText,
      createdAt: new Date(Date.now() - (index + 1) * 5_400_000).toISOString(),
    }, 'local_seed')
  })
}

function ensureLocalSeedHistory () {
  const current = readLocalHistory()
  if (current.length > 0) {
    return current
  }
  if (!cachedSeedHistory) {
    cachedSeedHistory = buildSeedHistory()
  }
  writeLocalHistory(cachedSeedHistory)
  return readLocalHistory()
}

function localFallbackConvert (payload = {}) {
  const result = computeConversion(payload)
  const historyItem = appendLocalHistory({
    categoryId: payload.categoryId,
    fromUnitId: payload.fromUnitId,
    toUnitId: payload.toUnitId,
    inputValue: result.inputValue,
    outputValue: result.outputValue,
    outputText: result.outputText,
    source: 'local_fallback',
  })

  return {
    result: {
      outputValue: result.outputValue,
      outputText: result.outputText,
      precisionMode: 'auto_scientific',
    },
    historyItem,
    syncMode: 'local_fallback',
  }
}

export function getCatalog () {
  return safeClone(CATALOG)
}

export async function convertAndPersist (payload = {}) {
  if (!REMOTE_SYNC_ENABLED) {
    return localFallbackConvert(payload)
  }

  try {
    const response = await apiPost(`${API_ROOT}/convert`, payload, { auth: false })
    const result = response?.data?.result || {}
    const historyItem = response?.data?.historyItem
      ? normalizeHistoryItem(response.data.historyItem, 'mysql')
      : null
    if (historyItem) {
      appendLocalHistory({ ...historyItem, source: 'mysql' })
    }

    return {
      result: {
        outputValue: Number(result.outputValue || 0),
        outputText: String(result.outputText || formatOutput(result.outputValue || 0)),
        precisionMode: result.precisionMode || 'auto_scientific',
      },
      historyItem,
      syncMode: response?.data?.syncMode || 'mysql',
    }
  } catch {
    return localFallbackConvert(payload)
  }
}

export async function fetchHistory (limit = 50) {
  const safeLimit = Math.max(1, Math.min(200, Math.floor(Number(limit || 50))))

  if (!REMOTE_SYNC_ENABLED) {
    const localItems = ensureLocalSeedHistory()
      .slice(0, safeLimit)
      .map(item => normalizeHistoryItem(item, item.source || 'local_fallback'))

    return {
      items: localItems,
      syncMode: 'local_fallback',
    }
  }

  try {
    const response = await apiGet(`${API_ROOT}/history?limit=${safeLimit}`, { auth: false })
    const items = Array.isArray(response?.data?.items)
      ? response.data.items.map(item => normalizeHistoryItem(item, 'mysql'))
      : []
    writeLocalHistory(items)

    return {
      items,
      syncMode: response?.data?.syncMode || 'mysql',
    }
  } catch {
    const localItems = ensureLocalSeedHistory()
      .slice(0, safeLimit)
      .map(item => normalizeHistoryItem(item, item.source || 'local_fallback'))

    return {
      items: localItems,
      syncMode: 'local_fallback',
    }
  }
}
