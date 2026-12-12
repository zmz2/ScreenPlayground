let configuredSessionSeed = ''
let sessionStreamIndex = 0

function hashSeed (value) {
  const text = String(value ?? '')
  let hash = 0x811C_9DC5
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 0x0100_0193)
  }
  return hash >>> 0
}

function globalExperimentSeed () {
  if (configuredSessionSeed) return configuredSessionSeed
  if (typeof globalThis === 'undefined') return ''
  return String(globalThis.__FAKEAPPS_EXPERIMENT_SEED__ ?? '').trim()
}

export function seedToUint32 (seed, namespace = '') {
  const raw = namespace ? `${String(seed ?? '')}:${namespace}` : String(seed ?? '')
  const numeric = Number(raw)
  if (!namespace && Number.isFinite(numeric)) return numeric >>> 0
  return hashSeed(raw)
}

export function setSessionSeed (seed = '') {
  configuredSessionSeed = String(seed ?? '').trim()
  sessionStreamIndex = 0
}

export function mulberry32 (seed = 1) {
  let t = Number(seed) >>> 0
  return () => {
    t += 0x6D_2B_79_F5
    let n = t
    n = Math.imul(n ^ (n >>> 15), n | 1)
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61)
    return ((n ^ (n >>> 14)) >>> 0) / 4_294_967_296
  }
}

export function createSessionRng (seed) {
  if (seed !== undefined && seed !== null && String(seed) !== '') {
    return mulberry32(seedToUint32(seed))
  }

  const experimentSeed = globalExperimentSeed()
  if (experimentSeed) {
    const streamSeed = seedToUint32(experimentSeed, `stream-${sessionStreamIndex}`)
    sessionStreamIndex += 1
    return mulberry32(streamSeed)
  }

  return mulberry32((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0)
}

export function randomInt (min, max, rng = Math.random) {
  const low = Math.ceil(min)
  const high = Math.floor(max)
  return Math.floor(rng() * (high - low + 1)) + low
}

export function randomFloat (min, max, rng = Math.random, digits = 1) {
  const value = min + (max - min) * rng()
  return Number(value.toFixed(digits))
}

export function pickByRng (list = [], rng = Math.random) {
  if (!Array.isArray(list) || list.length === 0) {
    return ''
  }
  return list[Math.floor(rng() * list.length)]
}

export function shuffleByRng (list = [], rng = Math.random) {
  const copied = [...list]
  for (let i = copied.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = copied[i]
    copied[i] = copied[j]
    copied[j] = tmp
  }
  return copied
}

export function chance (probability = 0.5, rng = Math.random) {
  return rng() < probability
}
