import { createMuseumFlowSeed, mfClone } from '@/apps/museum-flow/data/museumFlowMock'

const STORAGE_KEY = 'mf:museum-flow:session:v1'

function readStorage () {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return null
    }
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function writeStorage (value) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
}

export async function fetchMuseumFlowSession () {
  const existing = readStorage()
  if (existing) {
    return mfClone(existing)
  }
  const seed = createMuseumFlowSeed()
  writeStorage(seed)
  return mfClone(seed)
}

export async function resetMuseumFlowMockSession () {
  const seed = createMuseumFlowSeed()
  writeStorage(seed)
  return mfClone(seed)
}

export async function saveMuseumFlowSession (patch) {
  const existing = readStorage() || createMuseumFlowSeed()
  const next = {
    ...existing,
    ...mfClone(patch || {}),
  }
  writeStorage(next)
  return mfClone(next)
}
